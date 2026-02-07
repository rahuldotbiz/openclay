import ky from "ky";

export const api = ky.create({
  prefixUrl: "/api",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
  },
});

export interface ApiError {
  error: string;
  message?: string;
}

export async function handleApiError(error: unknown): Promise<string> {
  if (error instanceof Error) {
    try {
      const response = await (error as any).response?.json();
      return response?.error || response?.message || error.message;
    } catch {
      return error.message;
    }
  }
  return "An unexpected error occurred";
}
