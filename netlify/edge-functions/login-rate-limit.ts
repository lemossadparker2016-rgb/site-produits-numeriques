interface EdgeContext {
  next: () => Promise<Response>;
}

export const config = {
  path: "/api/admin/login",
  rateLimit: {
    windowLimit: 10,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
  },
};

export default async function handler(
  _request: Request,
  context: EdgeContext,
): Promise<Response> {
  return context.next();
}
