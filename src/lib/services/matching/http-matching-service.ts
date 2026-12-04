import { env } from "@/env";

import {
  GenerousAlgorithm,
  GreedyAlgorithm,
  GreedyGenAlgorithm,
  MinCostAlgorithm,
} from "@/config/algorithms";

import { type AlgorithmDTO } from "@/dto";
import { AlgorithmRunResult } from "@/dto/result/algorithm-run-result";

import { type AlgorithmFlag } from "@/db/types";

import {
  type MatchingDataDTO,
  matchingServiceResponseSchema,
} from "@/lib/validations/matching";

import {
  type IMatchingService,
  type MatchingServiceResponse,
  MatchingServiceError,
  MatchingServiceErrorCode,
} from "./types";

export class HttpMatchingService implements IMatchingService {
  private readonly builtInEndpoints: Record<string, string> = {
    [GenerousAlgorithm.displayName]: GenerousAlgorithm.matchingServiceEndpoint,
    [GreedyAlgorithm.displayName]: GreedyAlgorithm.matchingServiceEndpoint,
    [MinCostAlgorithm.displayName]: MinCostAlgorithm.matchingServiceEndpoint,
    [GreedyGenAlgorithm.displayName]:
      GreedyGenAlgorithm.matchingServiceEndpoint,
  };

  async executeAlgorithm(
    algorithm: AlgorithmDTO,
    matchingData: MatchingDataDTO,
  ): Promise<MatchingServiceResponse> {
    try {
      let endpoint: string;
      let requestData: MatchingDataDTO = matchingData;

      if (algorithm.builtIn) {
        if (!(algorithm.displayName in this.builtInEndpoints)) {
          throw new MatchingServiceError(
            MatchingServiceErrorCode.ALGORITHM_FAILED,
            `Unknown built-in algorithm: ${algorithm.displayName}`,
          );
        }
        endpoint = this.builtInEndpoints[algorithm.displayName]!;
      } else {
        endpoint = "";
        requestData = { ...matchingData, args: this.generateArgs(algorithm) };
      }

      const res = await fetch(`${env.MATCHING_SERVER_URL}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
        cache: "no-store",
        // TODO: test against the longest real algorithm runs (don't think anything ran for more than 5 mins though)
        signal: AbortSignal.timeout(5 * 60 * 1000),
      });

      if (!res.ok) {
        throw new Error(`Matching server responded with ${res.status}`);
      }

      const result = matchingServiceResponseSchema.safeParse(await res.json());

      if (!result.success) {
        throw new MatchingServiceError(
          MatchingServiceErrorCode.INVALID_RESPONSE,
          "Matching server did not return a valid response",
        );
      }

      const serverResponse = result.data;
      if (serverResponse.status === 400) {
        return {
          status: AlgorithmRunResult.INFEASIBLE,
          error: "Matching result is infeasible",
        };
      }

      const data = serverResponse.data;
      if (!data) {
        return {
          status: AlgorithmRunResult.EMPTY,
          error: "Matching result is empty",
        };
      }

      return { status: AlgorithmRunResult.OK, data };
    } catch (error) {
      if (error instanceof MatchingServiceError) {
        throw error;
      }

      if (error instanceof TypeError && isConnectionRefused(error.cause)) {
        throw new MatchingServiceError(
          MatchingServiceErrorCode.CONNECTION_FAILED,
          "Unable to connect to matching service",
          error,
        );
      }

      throw new MatchingServiceError(
        MatchingServiceErrorCode.ALGORITHM_FAILED,
        "Algorithm execution failed",
        error,
      );
    }
  }

  private toArg = (flag: AlgorithmFlag) => `-${flag.toLowerCase()}`;

  private generateArgs(algorithm: AlgorithmDTO) {
    const args = ["-na", "3", this.toArg(algorithm.flag1), "1"];

    if (algorithm.flag2) args.push(...[this.toArg(algorithm.flag2), "2"]);
    if (algorithm.flag3) args.push(...[this.toArg(algorithm.flag3), "3"]);

    return args;
  }
}

// fetch rejects with a TypeError whose cause carries the system error code
function isConnectionRefused(cause: unknown): boolean {
  return (
    typeof cause === "object" &&
    cause !== null &&
    "code" in cause &&
    cause.code === "ECONNREFUSED"
  );
}
