import {
  FolderCheckIcon,
  FolderXIcon,
  MailIcon,
  User2Icon,
} from "lucide-react";

import { app, metadataTitle } from "@/config/meta";
import { PAGES } from "@/config/pages";

import { ProjectAllocationStatus as PAS } from "@/dto";

import { CopyEmailLink } from "@/components/copy-email-link";
import { Heading, SectionHeading } from "@/components/heading";
import { MarkdownRenderer } from "@/components/markdown-editor";
import { PanelWrapper } from "@/components/panel-wrapper";
import { Separator } from "@/components/ui/separator";

import { unauthorised } from "@/lib/routing";
import { api } from "@/lib/trpc/server";
import { type InstanceParams } from "@/lib/validations/params";

export async function generateMetadata(props: {
  params: Promise<InstanceParams>;
}) {
  const params = await props.params;
  const { displayName } = await api.institution.instance.get({ params });

  return {
    title: metadataTitle([PAGES.myAllocation.title, displayName, app.name]),
  };
}

export default async function Page(props: { params: Promise<InstanceParams> }) {
  const params = await props.params;
  const { studentAllocationAccess } = await api.institution.instance.get({
    params,
  });

  if (!studentAllocationAccess) unauthorised({ params });

  const allocation = await api.user.student.getMaybeAllocation({ params });

  return (
    <PanelWrapper className="gap-10">
      <Heading>{PAGES.myAllocation.title}</Heading>
      {allocation.allocationMethod === PAS.UNALLOCATED ? (
        <div className="mt-9 flex flex-col gap-4">
          <SectionHeading icon={FolderXIcon}>Allocation</SectionHeading>
          <p>You have not been allocated a project</p>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          <SectionHeading icon={FolderCheckIcon}>
            {allocation.project.title}
          </SectionHeading>
          <div className="flex flex-col items-start">
            <div className="flex items-center gap-2 text-lg">
              <div className="text-muted-foreground">
                <User2Icon className="h-6 w-6" />
              </div>
              <p className="text-xl font-medium">
                {allocation.supervisor.name}
              </p>
            </div>
            <div className="flex items-center gap-2 text-lg">
              <div className="text-muted-foreground">
                <MailIcon className="h-6 w-6" />
              </div>
              <CopyEmailLink
                className="text-base font-medium"
                email={allocation.supervisor.email}
              />
            </div>
            <Separator className="my-6" />
            <MarkdownRenderer source={allocation.project.description} />
          </div>
        </div>
      )}
    </PanelWrapper>
  );
}
