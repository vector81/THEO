export default async function handler(_req: any, res: any) {
  // TODO v0.2: multipart .xlsx/.csv/.pdf upload parsing.
  res.status(501).json({ error: "upload_ingest_todo_v0_2" });
}
