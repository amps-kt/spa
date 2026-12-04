import { PAGES } from "@/config/pages";

import {
  type UserDTO,
  type InstanceDTO,
  type GroupDTO,
  type SubGroupDTO,
} from "@/dto";

import { type DataAccessScope, ScopedDataObject } from "@/db/scope";
import { Transformers as T } from "@/db/transformers";
import { Role } from "@/db/types";

import { assert } from "@/lib/utils/assert";
import { expand } from "@/lib/utils/instance-params";
import {
  type GroupParams,
  type SubGroupParams,
  type InstanceParams,
  type ProjectParams,
} from "@/lib/validations/params";

import { Institution } from "../space/institution";

import { UrlSegment } from "..";

import type {
  GroupAdmin,
  Marker,
  Reader,
  Student,
  SubGroupAdmin,
  SuperAdmin,
  Supervisor,
} from ".";

export class User extends ScopedDataObject {
  id: string;
  private _data: UserDTO | undefined;

  constructor(sc: DataAccessScope, id: string) {
    super(sc);
    this.id = id;
  }

  public async create(user: UserDTO): Promise<UserDTO> {
    return await this.db.user.create({ data: T.toUserDTO(user) });
  }

  public async toMaybeDTO(): Promise<UserDTO | undefined> {
    this._data ??=
      (await this.db.user.findFirst({ where: { id: this.id } })) ?? undefined;
    return this._data;
  }

  public async toDTO(): Promise<UserDTO> {
    this._data ??= await this.db.user.findFirstOrThrow({
      where: { id: this.id },
    });
    return this._data;
  }

  static fromDTO(sc: DataAccessScope, data: UserDTO): User {
    const user = new User(sc, data.id);
    user._data = data;
    return user;
  }

  // --- kind checks:
  public async isSuperAdmin(): Promise<boolean> {
    return !!(await this.db.superAdmin.findFirst({
      where: { userId: this.id },
    }));
  }

  public async isGroupAdmin(groupParams: GroupParams): Promise<boolean> {
    return !!(await this.db.groupAdmin.findFirst({
      where: { userId: this.id, allocationGroupId: groupParams.group },
    }));
  }

  public async isSubGroupAdmin(
    subGroupParams: SubGroupParams,
  ): Promise<boolean> {
    return !!(await this.db.subGroupAdmin.findFirst({
      where: {
        userId: this.id,
        allocationSubGroupId: subGroupParams.subGroup,
        allocationGroupId: subGroupParams.group,
      },
    }));
  }

  public async isGroupAdminOrBetter(params: GroupParams): Promise<boolean> {
    return (await this.isSuperAdmin()) || (await this.isGroupAdmin(params));
  }

  public async isSubGroupAdminOrBetter(
    params: SubGroupParams,
  ): Promise<boolean> {
    return (
      (await this.isGroupAdminOrBetter({ group: params.group })) ||
      (await this.isSubGroupAdmin(params))
    );
  }

  public async isStudent(params: InstanceParams): Promise<boolean> {
    return !!(await this.db.studentDetails.findFirst({
      where: { ...expand(params), userId: this.id },
    }));
  }

  public async isSupervisor(params: InstanceParams): Promise<boolean> {
    return !!(await this.db.supervisorDetails.findFirst({
      where: { ...expand(params), userId: this.id },
    }));
  }

  public async isProjectSupervisor(id: string): Promise<boolean> {
    return !!(await this.db.project.findFirst({
      where: { id, supervisorId: this.id },
    }));
  }

  public async isReader(params: InstanceParams): Promise<boolean> {
    return !!(await this.db.readerDetails.findFirst({
      where: { ...expand(params), userId: this.id },
    }));
  }

  public async isMarker(params: InstanceParams): Promise<boolean> {
    return (await this.isSupervisor(params)) || (await this.isReader(params));
  }

  public async isStudentMarker(
    params: InstanceParams,
    studentId: string,
  ): Promise<boolean> {
    return !!(await this.db.project.findFirst({
      where: {
        ...expand(params),
        studentAllocations: { some: { student: { userId: studentId } } },

        OR: [
          { supervisorId: this.id }, // is supervisor
          { readerAllocations: { some: { readerId: this.id } } }, // is reader
        ],
      },
    }));
  }

  public async isStaff(params: InstanceParams): Promise<boolean> {
    return (
      (await this.isSubGroupAdminOrBetter(params)) ||
      (await this.isMarker(params))
    );
  }

  public async isMember(params: InstanceParams): Promise<boolean> {
    return (await this.isStaff(params)) || (await this.isStudent(params));
  }

  // admins are members of an instance without participating in it
  // so they have no userInInstance record and nothing to join
  // if a user is not in an instance at all, they obviously haven't joined
  public async isJoined(params: InstanceParams): Promise<boolean> {
    if (await this.isSubGroupAdminOrBetter(params)) return true;

    const membership = await this.db.userInInstance.findUnique({
      where: { instanceMembership: { ...expand(params), userId: this.id } },
    });

    return membership?.joined ?? false;
  }
  public async canViewProject(params: ProjectParams): Promise<boolean> {
    // if you are any sort of staff member
    if (await this.isStaff(params)) return true;

    // or if you are a student and are eligible for this project and it hasn't been pre-allocated to anyone else
    const student = await this.toStudent(params);
    const { flag: studentFlag } = await student.get();
    return !!(await this.db.project.findFirst({
      where: {
        id: params.projectId,
        flagsOnProject: { some: { flagId: studentFlag.id } },
        OR: [
          // if this project is pre-allocated it must be yours
          { preAllocatedStudentId: this.id },
          // otherwise it must not be preallocated
          { preAllocatedStudentId: null },
        ],
      },
    }));
  }

  public async canSeeProjectAsStudent(params: ProjectParams): Promise<boolean> {
    assert(await this.isStudent(params), "User must be Student");
    const student = await this.toStudent(params);

    return await student.canViewProject(params);
  }

  public async getRolesInInstance(
    instanceParams: InstanceParams,
  ): Promise<Set<Role>> {
    const roles = new Set<Role>();

    if (await this.isSubGroupAdminOrBetter(instanceParams)) {
      roles.add(Role.ADMIN);
    }
    if (await this.isStudent(instanceParams)) {
      roles.add(Role.STUDENT);
    }
    if (await this.isReader(instanceParams)) {
      roles.add(Role.READER);
    }
    if (await this.isSupervisor(instanceParams)) {
      roles.add(Role.SUPERVISOR);
    }

    return roles;
  }

  // --- conversions
  public toUser(): User {
    return new User(this.sc, this.id);
  }

  public async toSuperAdmin(): Promise<SuperAdmin> {
    if (!(await this.isSuperAdmin())) throw new Error("unauthorised");
    const { SuperAdmin } = await import(".");
    return new SuperAdmin(this.sc, this.id);
  }

  public async toGroupAdmin(groupParams: GroupParams): Promise<GroupAdmin> {
    if (!(await this.isGroupAdminOrBetter(groupParams)))
      throw new Error("unauthorised");
    const { GroupAdmin } = await import(".");
    return new GroupAdmin(this.sc, this.id, groupParams);
  }

  public async toSubGroupAdmin(
    subGroupParams: SubGroupParams,
  ): Promise<SubGroupAdmin> {
    if (!(await this.isSubGroupAdminOrBetter(subGroupParams)))
      throw new Error("unauthorised");
    const { SubGroupAdmin } = await import(".");
    return new SubGroupAdmin(this.sc, this.id, subGroupParams);
  }

  public async toStudent(instanceParams: InstanceParams): Promise<Student> {
    if (!(await this.isStudent(instanceParams)))
      throw new Error("unauthorised");

    const { Student } = await import(".");
    return new Student(this.sc, this.id, instanceParams);
  }

  public async toSupervisor(
    instanceParams: InstanceParams,
  ): Promise<Supervisor> {
    if (!(await this.isSupervisor(instanceParams)))
      throw new Error("User is not a supervisor in this instance");

    const { Supervisor } = await import(".");
    return new Supervisor(this.sc, this.id, instanceParams);
  }

  public async toReader(instanceParams: InstanceParams): Promise<Reader> {
    if (!(await this.isReader(instanceParams))) throw new Error("unauthorised");

    const { Reader } = await import(".");
    return new Reader(this.sc, this.id, instanceParams);
  }

  public async toMarker(instanceParams: InstanceParams): Promise<Marker> {
    if (!(await this.isMarker(instanceParams))) throw new Error("unauthorised");

    const { Marker } = await import(".");
    return new Marker(this.sc, this.id, instanceParams);
  }

  // --- Other methods
  public async hasSelfDefinedProject(instanceParams: InstanceParams) {
    if (!(await this.isStudent(instanceParams))) return false;

    return await this.toStudent(instanceParams).then((s) =>
      s.hasSelfDefinedProject(),
    );
  }

  public async getManagedGroups(): Promise<GroupDTO[]> {
    const groups = await this.db.allocationGroup.findMany({
      where: { groupAdmins: { some: { userId: this.id } } },
    });

    return groups.map((x) => T.toGroupDTO(x));
  }

  public async getManagedSubGroups(): Promise<SubGroupDTO[]> {
    const subGroups = await this.db.allocationSubGroup.findMany({
      where: {
        OR: [
          { subGroupAdmins: { some: { userId: this.id } } },
          { allocationGroup: { groupAdmins: { some: { userId: this.id } } } },
        ],
      },
    });

    return subGroups.map((x) => T.toSubGroupDTO(x));
  }

  public async getManagedSubGroupsWithGroups(): Promise<
    { group: GroupDTO; subGroup: SubGroupDTO }[]
  > {
    const subGroups = await this.db.allocationSubGroup.findMany({
      where: {
        OR: [
          { subGroupAdmins: { some: { userId: this.id } } },
          { allocationGroup: { groupAdmins: { some: { userId: this.id } } } },
        ],
      },
      include: { allocationGroup: true },
    });

    return subGroups.map((subGroup) => ({
      group: T.toGroupDTO(subGroup.allocationGroup),
      subGroup: T.toSubGroupDTO(subGroup),
    }));
  }

  public async getInstances(): Promise<InstanceDTO[]> {
    if (await this.isSuperAdmin()) {
      return await new Institution(this.sc).getInstances();
    }

    const instanceData = await this.db.allocationInstance.findMany({
      where: {
        OR: [
          { users: { some: { userId: this.id } } },
          {
            allocationSubGroup: {
              subGroupAdmins: { some: { userId: this.id } },
            },
          },
          {
            allocationSubGroup: {
              allocationGroup: { groupAdmins: { some: { userId: this.id } } },
            },
          },
        ],
      },
    });

    return instanceData.map((x) => T.toAllocationInstanceDTO(x));
  }

  public async authoriseBreadcrumbs(
    segments: string[],
  ): Promise<{ segment: string; access: boolean }[]> {
    const [group, subGroup, instance, staticSegment, id, modifier] = segments;
    const res: { segment: string; access: boolean }[] = [];

    const addSegment = (segment: string | undefined, access: boolean) => {
      if (segment && typeof segment === "string") {
        res.push({ segment, access });
      }
    };

    if (group === PAGES.me.href) {
      addSegment(group, true);
      if (subGroup) throw new Error("Unknown Segment");
      return res;
    }

    if (group === PAGES.superAdminPanel.href) {
      const isSuperAdmin = await this.isSuperAdmin();
      addSegment(group, isSuperAdmin);

      if (subGroup === PAGES.newGroup.href) {
        addSegment(subGroup, isSuperAdmin);
      } else if (subGroup === PAGES.userManagement.href) {
        addSegment(subGroup, isSuperAdmin);
        if (instance) {
          addSegment(instance, isSuperAdmin);
          if (staticSegment) throw new Error("Unknown Segment");
        }
      } else if (subGroup) throw new Error("Unknown Segment");

      return res;
    }

    if (group) {
      addSegment(group, await this.isGroupAdminOrBetter({ group }));

      if (subGroup === PAGES.newSubGroup.href) {
        addSegment(subGroup, await this.isGroupAdminOrBetter({ group }));

        if (instance) throw new Error("Unknown Segment");
        return res;
      }
    }

    if (group && subGroup) {
      addSegment(
        subGroup,
        await this.isSubGroupAdminOrBetter({ group, subGroup }),
      );

      if (instance === PAGES.newInstance.href) {
        addSegment(
          instance,
          await this.isSubGroupAdminOrBetter({ group, subGroup }),
        );

        if (staticSegment) throw new Error("Unknown Segment");
        return res;
      }
    }

    if (group && subGroup && instance) {
      addSegment(instance, await this.isMember({ group, subGroup, instance }));
    }

    if (staticSegment) {
      if (!UrlSegment.isStaticValid(staticSegment)) {
        addSegment(staticSegment, false);
        addSegment(id, false);
        return res;
      }

      const segmentRoles = UrlSegment.getSegmentRoles(staticSegment);
      const userRoles = await this.getRolesInInstance({
        group,
        subGroup,
        instance,
      });

      const staticSegmentAccess = userRoles.intersection(segmentRoles).size > 0;

      addSegment(staticSegment, staticSegmentAccess);

      if (id && UrlSegment.hasSubRoute(staticSegment)) {
        addSegment(id, staticSegmentAccess);
      } else if (id && !UrlSegment.hasSubRoute(staticSegment)) {
        throw new Error("Unknown Segment");
      }
      const allowedModifiers: Record<string, string> = {
        [PAGES.allSupervisors.href]: PAGES.newSupervisorProject.href,
        [PAGES.allStudents.href]: PAGES.studentPreferences.href,
        [PAGES.allProjects.href]: PAGES.editProject.href,
      };

      if (allowedModifiers[staticSegment] === modifier) {
        addSegment(modifier, staticSegmentAccess);
      } else if (modifier) {
        throw new Error("Unknown Segment");
      }
    }

    return res;
  }

  public async joinInstance(params: InstanceParams): Promise<void> {
    await this.db.userInInstance.updateMany({
      where: { ...expand(params), userId: this.id },
      data: { joined: true },
    });
  }
}
