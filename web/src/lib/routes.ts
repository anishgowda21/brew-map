export const pkgPath = (id: string, tab?: "commands") =>
  `/packages/${id.split("/").map(encodeURIComponent).join("/")}${tab ? `?tab=${tab}` : ""}`;
export const cleanupPath = (id: string) =>
  `/cleanup?remove=${encodeURIComponent(id)}`;
