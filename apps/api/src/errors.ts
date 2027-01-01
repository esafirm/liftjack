/** Every error the API answers with: its status and English sentence. Clients key their own wording on the id. */
export const CODES = {
  VALIDATION_FAILED: [422, "Some of the details you entered aren't valid."],
  INVALID_CREDENTIALS: [401, "Invalid email or password."],
  EMAIL_TAKEN: [409, "That email is already registered."],
  REGISTRATION_CLOSED: [403, "Registration is closed on this server."],
  INVITE_CODE_INVALID: [403, "That invite code isn't valid."],
  CONSENT_REQUIRED: [422, "You need to agree to the Terms and Privacy policy to create an account."],
  PASSWORD_TOO_LONG: [400, "Password must be 72 bytes or fewer — accented letters and emoji count for more than one."],
  PASSWORD_UNCHANGED: [400, "Your new password must be different from your current one."],
  WRONG_CURRENT_PASSWORD: [401, "Your current password is incorrect."],
  GOOGLE_SIGN_IN_EXPIRED: [400, "That Google sign-in expired. Continue with Google again."],
  GOOGLE_ACCOUNT_EXISTS: [409, "{{email}} already has an account here. Enter its password to connect it to Google."],
  GOOGLE_CONFIRM_REQUIRED: [403, "Confirm it's you with Google first."],
  ACCOUNT_NOT_FOUND: [401, "That account no longer exists."],
  PASSWORD_CHANGED_ELSEWHERE: [409, "Your password was changed elsewhere. Please try again."],
  PASSWORD_CHANGED_SIGN_IN_AGAIN: [401, "Your password changed. Please sign in again."],
  EMAIL_CHANGED_SIGN_IN_AGAIN: [401, "Your email changed. Please sign in again."],
  SIGN_IN_REQUIRED: [401, "You need to sign in to do that."],
  SESSION_INVALID: [401, "Your session isn't valid. Please sign in again."],
  SESSION_EXPIRED: [401, "Your session expired. Please sign in again."],
  WRONG_TOKEN_TYPE: [401, "That token can't be used here."],
  ADMIN_REQUIRED: [403, "Only an administrator can do that."],
  DEMO_ACCOUNT_PROTECTED: [403, "The demo account can't be changed or deleted."],
  INTERNAL_ERROR: [500, "Something went wrong on the server."],
  DATABASE_BUSY: [503, "The database is busy. Try again in a moment."],
  RATE_LIMITED: [429, "Too many requests. Wait a moment and try again."],
  REQUIRED: [422, "{{field}} is a required field."],
  INVALID_EMAIL: [422, "{{field}} must be a valid email address."],
  TOO_SHORT: [422, "{{field}} must be at least {{min}} characters in length."],
  TOO_LONG: [422, "{{field}} must be a maximum of {{max}} characters in length."],
  TOO_MANY_ITEMS: [422, "{{field}} must contain at maximum {{max}} items."],
  BELOW_MINIMUM: [422, "{{field}} must be {{min}} or greater."],
  NOT_ABOVE_MINIMUM: [422, "{{field}} must be greater than {{min}}."],
  ABOVE_MAXIMUM: [422, "{{field}} must be {{max}} or less."],
  NOT_AN_OPTION: [422, "{{field}} must be one of: {{options}}."],
  TOO_MANY_WORKOUT_SETS: [422, "A workout can't have more than {{max}} sets."],
  SUPERSET_NOT_CONTIGUOUS: [422, "Exercises in a superset must be next to each other."],
  TOO_MANY_PROGRAM_ROWS: [422, "A program can't have more than {{max}} days, exercises and sets combined."],
  INVALID_FIELD: [422, "{{field}} isn't valid."],
  INVALID_ID: [400, "That id isn't valid."],
  INVALID_EXERCISE_ID: [400, "That exercise id isn't valid."],
  INVALID_PROGRAM_ID: [400, "That program id isn't valid."],
  INVALID_WORKOUT_ID: [400, "That workout id isn't valid."],
  ENTRY_NOT_FOUND: [404, "That entry no longer exists."],
  SAVED_FOOD_NOT_FOUND: [404, "That saved food no longer exists."],
  EXERCISE_NOT_FOUND: [404, "That exercise no longer exists."],
  PROGRAM_NOT_FOUND: [404, "That program no longer exists."],
  WORKOUT_NOT_FOUND: [404, "That workout no longer exists."],
  EXERCISE_NAME_TAKEN: [409, "You already have an exercise called {{name}}."],
  EXERCISE_NOT_CUSTOM: [403, "Only exercises you created can be changed."],
  INVALID_TAXONOMY: [422, "{{field}} isn't one of the known values."],
  CUSTOM_EXERCISE_LIMIT: [409, "You can have up to {{limit}} custom exercises. Archive one to make room."],
  INSTRUCTIONS_TOO_MANY: [422, "An exercise can have up to {{max}} steps."],
  INSTRUCTION_TOO_LONG: [422, "Each step must be {{max}} characters or fewer."],
  INSTRUCTION_CONTROL_CHARS: [422, "A step can't contain line breaks or other control characters."],
  INSTRUCTIONS_TEXT_TOO_LONG: [422, "Instructions must be {{max}} characters or fewer."],
  INVALID_CLIENT_ID: [422, "That request id isn't valid."],
  WEIGHT_DAY_TAKEN: [409, "You already logged a weight for that day."],
  ENTRY_DELETED: [410, "That entry was deleted."],
  WORKOUT_DELETED: [410, "That workout was deleted."],
  INVALID_MERGE_TARGET: [400, "Choose a different exercise to merge into."],
  PHOTO_INVALID: [422, "That file isn't a photo Liftjack can read. Use a JPEG, PNG or WebP."],
  PHOTO_TOO_LARGE: [413, "That photo is too large. Use a smaller one, under 1.9 MB."],
  UNKNOWN_EXERCISES: [400, "One or more of those exercises no longer exist."],
  IMPORT_FILE_MISSING: [400, "Choose a file to import."],
  IMPORT_FORMAT_UNKNOWN: [422, "Liftjack can't read that file. Use a workout history CSV with one row per set, such as a Liftjack export."],
  IMPORT_FILE_TOO_LARGE: [413, "That file is too large. Use one under 20 MB."],
  IMPORT_FILE_TOO_COMPLEX: [422, "That file has more columns, workouts or exercises than Liftjack can import."],
  IMPORT_DATE_ORDER_REQUIRED: [400, "Say whether the dates in that file are day first or month first."],
  IMPORT_DATE_ORDER_CONFLICT: [422, "The dates in that file mix day-first and month-first, so Liftjack can't tell which is right."],
  IMPORT_FILE_EMPTY: [422, "That file has no workouts in it."],
  IMPORT_UNIT_REQUIRED: [400, "Say whether the weights in that file are in kg or lb."],
  IMPORT_OPTIONS_INVALID: [400, "The import choices weren't valid."],
  IMPORT_EXERCISES_UNMAPPED: [400, "Some exercises in that file still need a choice."],
  INVALID_EXPORT_FORMAT: [400, "Format must be json or csv."],
  INVALID_DATE: [400, "Date must be in YYYY-MM-DD format."],
  INVALID_LOGGED_ON: [400, "Logged on must be in YYYY-MM-DD format."],
  INVALID_FROM_DATE: [400, "From must be in YYYY-MM-DD format."],
  INVALID_TO_DATE: [400, "To must be in YYYY-MM-DD format."],
  FOOD_NAME_TOO_LONG: [400, "Name must be {{max}} characters or fewer."],
  FOOD_BRAND_TOO_LONG: [400, "Brand must be {{max}} characters or fewer."],
  SERVING_SIZE_TOO_LONG: [400, "Serving size must be {{max}} characters or fewer."],
  BARCODE_TOO_LONG: [400, "Barcode must be {{max}} characters or fewer."],
  IMAGE_URL_TOO_LONG: [400, "Image URL must be {{max}} characters or fewer."],
  SEARCH_TERM_REQUIRED: [400, "A search term is required."],
  INVALID_BARCODE: [400, "That barcode isn't valid."],
  PRODUCT_NOT_FOUND: [404, "No product matched that barcode."],
  FOOD_DATABASE_TIMEOUT: [503, "The food database didn't respond in time. Try again."],
  FOOD_DATABASE_UNREACHABLE: [503, "Couldn't reach the food database."],
  FOOD_SEARCH_UNAVAILABLE: [503, "Food search is temporarily unavailable."],
  BARCODE_LOOKUP_UNAVAILABLE: [503, "Barcode lookup is temporarily unavailable."],
  NO_EXERCISE_CATALOG: [400, "This server has no exercise catalog configured."],
  EXERCISE_CATALOG_UNREACHABLE: [503, "Couldn't reach the exercise catalog."],
  EXERCISE_SYNC_RUNNING: [409, "An exercise sync is already running. Try again when it finishes."],
  EXERCISE_CATALOG_SHRANK: [409, "The exercise catalog lists far fewer exercises than this server holds, so none were removed. If that is right, a server operator can confirm it with confirm_removals=true."],
  DISPLAY_NAME_CONTROL_CHARS: [400, "A name can't contain line breaks or other control characters."],
  TIMEZONE_EMPTY: [400, "Timezone can't be empty."],
  UNKNOWN_TIMEZONE: [400, "Unknown timezone: {{timezone}}."],
  NOT_A_NUMBER: [400, "{{field}} must be a number."],
  NOT_TEXT: [400, "{{field}} must be text."],
  NOT_TRUE_OR_FALSE: [400, "{{field}} must be true or false."],
  NOT_A_LIST: [400, "{{field}} must be a list."],
  NOT_AN_OBJECT: [400, "{{field}} must be an object."],
  BODY_WRONG_TYPE: [400, "The request body had a field of the wrong type."],
  BODY_NOT_JSON: [400, "The request body wasn't valid JSON."],
  BODY_EMPTY: [400, "The request body was empty."],
  BODY_UNREADABLE: [400, "The request couldn't be read."],
  BODY_TOO_LARGE: [413, "The request is too large."],
  INVALID_FIELDS: [400, "Some of the details you entered aren't valid."],
} as const satisfies Record<string, readonly [number, string]>

export type CodeId = keyof typeof CODES
export type Params = Record<string, unknown>

export const label = (field: string) => {
  const spaced = field.replaceAll('_', ' ')
  return spaced.charAt(0).toUpperCase() + spaced.slice(1)
}

export function sentence(code: CodeId, params: Params = {}): string {
  return CODES[code][1].replace(/\{\{(\w+)\}\}/g, (whole, name: string) => {
    const v = params[name]
    if (v === undefined) return whole
    if (typeof v === 'number') return v.toLocaleString('en-US', { maximumFractionDigits: 20, useGrouping: false })
    return name === 'field' ? label(String(v)) : String(v)
  })
}

/** Throw it anywhere in a handler or a store: app.ts turns it into the JSON body the clients read. */
export class ApiError extends Error {
  constructor(
    readonly code: CodeId,
    readonly params: Params = {},
    readonly options: { message?: string; headers?: Record<string, string> } = {},
  ) {
    super(options.message ?? sentence(code, params))
  }
  get status() {
    return CODES[this.code][0]
  }
  body() {
    const { code, params } = this
    return { error: this.message, code, ...(Object.keys(params).length ? { params } : {}) }
  }
}
