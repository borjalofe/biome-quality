// A concise async arrow with several parameters: the arrow branch binds the
// whole parameter list, so the wrapper is still reported.
export const add = async (left, right) => Promise.resolve(left + right);
