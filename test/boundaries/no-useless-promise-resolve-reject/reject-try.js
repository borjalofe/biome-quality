// A rejected wrapper inside a try: reported, never rewritten, because a local
// catch would start receiving the error a throw would feed it.
export async function load() {
  try {
    return Promise.reject(new Error("failed"));
  } catch (error) {
    return error.message;
  }
}
