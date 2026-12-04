import {
  type MatchingOutput,
  type MatchingInput,
  type IReaderAllocator,
  matchingOutputSchema,
} from "./types";

export class HttpReaderAllocator implements IReaderAllocator {
  private server_url: string;

  public constructor(server_url: string) {
    this.server_url = server_url;
  }

  public async allocate(inputData: MatchingInput): Promise<MatchingOutput> {
    const res = await fetch(`${this.server_url}/rpa`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(inputData),
      cache: "no-store",
      // TODO: test against the longest real algorithm runs (don't think anything ran for more than 5 mins though)
      signal: AbortSignal.timeout(5 * 60 * 1000),
    });

    if (!res.ok) {
      throw new Error(`Matching server responded with ${res.status}`);
    }

    const result = matchingOutputSchema.safeParse(await res.json());

    if (!result.success) {
      throw new Error("Matching server did not return a valid response");
    }

    return result.data;
  }
}
