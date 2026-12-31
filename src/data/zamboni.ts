/** The job at the ice rink: drive the Zamboni over all of the ice, park it where it was, and get paid. */
export const zamboniJob = {
  pay: 25,
  button: 'Drive the Zamboni',
  /** What she has to do now. */
  says: {
    out: 'Drive onto the ice',
    clean: 'Clean all of the ice',
    park: 'All clean! Now park it again',
    parking: 'All clean! Now park it again',
    paid: 'The ice is like a mirror!',
  },
} as const;
export type DriveStep = keyof typeof zamboniJob.says;
