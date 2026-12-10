// A concise async arrow with a default value.
export const fallback = async (value = 1) => Promise.reject(new Error(String(value)));
