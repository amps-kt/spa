import { Grade } from "@/logic/grading";
import { assert, integer, pre, property } from "fast-check";
import { expect, test, describe } from "vitest";

import { MIN_PASSING_GRADE } from "@/config/grades";

import { GradingResult } from "@/dto/result/grading-result";

const A1 = Grade.toInt("A1");
const A2 = Grade.toInt("A2");
const A3 = Grade.toInt("A3");

const D3 = Grade.toInt(MIN_PASSING_GRADE);

const H = Grade.toInt("H");

describe("Autoresolve", () => {
  test("A1 A1 Moderate", () => {
    const res = Grade.autoResolve({ supervisorGrade: A1, readerGrade: A1 });

    expect(res.status).toEqual(GradingResult.MODERATE);
  });

  test("A1 A2 Moderate", () => {
    const res = Grade.autoResolve({ supervisorGrade: A1, readerGrade: A2 });

    expect(res.status).toEqual(GradingResult.MODERATE);
  });

  test("A2 A1 Auto A2", () => {
    const res = Grade.autoResolve({ supervisorGrade: A2, readerGrade: A1 });

    expect(res).toEqual({ status: GradingResult.AUTO_RESOLVED, grade: A2 });
  });

  test("H H Moderate", () => {
    const res = Grade.autoResolve({ supervisorGrade: H, readerGrade: H });

    expect(res.status).toEqual(GradingResult.MODERATE);
  });

  describe("properties", () => {
    test("Fail Moderate", () => {
      assert(
        property(integer({ max: D3 - 1, min: H }), (grade) => {
          const res = Grade.autoResolve({
            supervisorGrade: grade,
            readerGrade: grade,
          });

          return res.status === GradingResult.MODERATE;
        }),
      );
    });

    test("Diff +1 always OK", () => {
      assert(
        property(integer({ min: D3, max: A2 }), (grade) => {
          const res = Grade.autoResolve({
            supervisorGrade: grade,
            readerGrade: grade + 1,
          });
          return (
            res.status === GradingResult.AUTO_RESOLVED && res.grade === grade
          );
        }),
      );
    });

    test("Diff -1 always OK", () => {
      assert(
        property(integer({ min: D3, max: A2 }), (grade) => {
          const res = Grade.autoResolve({
            supervisorGrade: grade,
            readerGrade: grade - 1,
          });
          return (
            res.status === GradingResult.AUTO_RESOLVED && res.grade === grade
          );
        }),
      );
    });

    test("Diff 2 same band OK, cross band NEGOTIATE1", () => {
      assert(
        property(
          integer({ min: D3, max: A3 }),
          integer({ min: D3, max: A3 }),
          (x, y) => {
            pre(Math.abs(x - y) === 2);

            const res = Grade.autoResolve({
              supervisorGrade: x,
              readerGrade: y,
            });

            if (Grade.getMajorBand(x) === Grade.getMajorBand(y)) {
              return (
                res.status === GradingResult.AUTO_RESOLVED &&
                res.grade === Math.min(x, y) + 1
              );
            } else {
              return res.status === GradingResult.NEGOTIATE1;
            }
          },
        ),
      );
    });

    test("Diff 3+ NEGOTIATE2", () => {
      assert(
        property(
          integer({ min: H, max: A1 }),
          integer({ min: H, max: A1 }),
          (x, y) => {
            pre(Math.abs(x - y) >= 3);

            const res = Grade.autoResolve({
              supervisorGrade: x,
              readerGrade: y,
            });

            return res.status === GradingResult.NEGOTIATE2;
          },
        ),
      );
    });
  });
});
