import { z } from 'zod'

// Friendly default text for validation failures that have no message of their own, so
// `details.fields` never shows zod phrasing like "Too small: expected string to have >=1 characters".
// A message written on a schema (e.g. .min(8, '...')) always wins over these.
export default defineNitroPlugin(() => {
  z.config({
    customError: (issue) => {
      switch (issue.code) {
        case 'invalid_type':
          return issue.input === undefined ? 'This field is required.' : 'Enter a valid value.'
        case 'too_small':
          if (issue.origin === 'string') return issue.minimum === 1 ? 'This field can’t be empty.' : `Use at least ${issue.minimum} characters.`
          if (issue.origin === 'array') return `Choose at least ${issue.minimum}.`
          return `Must be at least ${issue.minimum}.`
        case 'too_big':
          if (issue.origin === 'string') return `Use ${issue.maximum} characters or fewer.`
          if (issue.origin === 'array') return `Choose at most ${issue.maximum}.`
          return `Must be ${issue.maximum} or less.`
        case 'invalid_format':
          return issue.format === 'email' ? 'Enter a valid email address.' : 'That format isn’t valid.'
        case 'invalid_value':
          return 'Choose one of the available options.'
        case 'unrecognized_keys':
          return 'That field isn’t allowed here.'
        default:
          return undefined
      }
    },
  })
})
