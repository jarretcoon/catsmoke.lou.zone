/** Long work written as steps (a generator, so a district's build can spread it over frames), done in one go: for the tests and small jobs. */
export function allAtOnce<T>(steps: Generator<unknown, T, void>): T {
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
}
