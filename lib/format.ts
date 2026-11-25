export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join("") || "?"
  );
}

/** "inventory.view" -> { module: "Inventory", action: "View" } */
export function describePermission(permission: string) {
  const [module = permission, action = ""] = permission.split(".");
  const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return { module: title(module), action: title(action) };
}
