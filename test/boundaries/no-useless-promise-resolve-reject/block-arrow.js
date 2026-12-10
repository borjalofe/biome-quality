// A block-bodied async arrow, the documented false negative: the arrow branch
// binds a concise body only.
export const load = async (value) => {
  return Promise.resolve(value);
};
