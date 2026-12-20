const seg = (id: string) =>
  id.split("/").map(encodeURIComponent).join("/");

export const pkgPath = (id: string, tab?: "commands") =>
  `/packages/${seg(id)}${tab ? `?tab=${tab}` : ""}`;

export const cleanupPath = (id: string, list?: "oldest") =>
  `/cleanup/${seg(id)}${list ? `?list=${list}` : ""}`;

export const treePath = (id: string) =>
  `/insights/tree?tree=${encodeURIComponent(id)}`;
