/**
 * Which pages may call the API from a browser on another origin: the ones in
 * `CORS_ORIGIN`, or, unset, whatever is served from this same computer (Vite).
 */
export const allowedOrigin: (string | RegExp)[] = process.env.CORS_ORIGIN?.split(",") ?? [
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
];

export function isAllowedOrigin(origin: string): boolean {
  return allowedOrigin.some((o) => (typeof o === "string" ? o === origin : o.test(origin)));
}
