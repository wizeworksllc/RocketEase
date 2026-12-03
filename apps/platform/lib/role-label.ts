/** A workspace role as people read it: "client_approver" → "Client approver". */
export const roleLabel = (role: string) => {
  const s = role.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};
