export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  // TODO v0.1: parse inbound email with mailparser + cheerio, then enqueue extract job.
  res.status(202).json({ accepted: true, source: "email" });
}
