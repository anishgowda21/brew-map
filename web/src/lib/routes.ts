export const pkgPath = (id: string) =>
  `/packages/${id.split("/").map(encodeURIComponent).join("/")}`;
