# @construkt-kit/utils

Stateless, framework-agnostic utilities shared across Construkt Kit frontend apps. An app's bundle carries only the
modules it imports from: `buildQueryString` and `isIsoDate` bring neither dayjs, which `date` uses, nor Zod, which
`validation` uses.

## Exports

| Module         | Exports                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **array**      | `transformArray`, `addOrRemove`, `addOrRemoveByKey`, `sameItems`, `getFirstItemId`, `getLastItemId`, `findInTree`                                                                                                                                                                                                                                                                                                                                                              |
| **color**      | `parseColor`, `formatColor`, `convertColor`, `isColorEqual`, `getColorChannels`, `hasColorChannel`, `getColorAxes`, `getColorChannelValue`, `setColorChannelValue`, `getColorChannelRange`, `getColorChannelValuePercent`, `getColorChannelPercentValue`, `incrementColorChannel`, `decrementColorChannel`, `formatColorChannelValue`; types `Color`, `RgbColor`, `HslColor`, `HsbColor`, `ColorFormat`, `ColorStringFormat`, `ColorChannel`, `ColorChannelRange`, `ColorAxes` |
| **date**       | `parseDate`, `formatDateDefault`, `formatDateValue`, `formatDateRelative`, `toIsoDay`                                                                                                                                                                                                                                                                                                                                                                                          |
| **enum**       | `isEnumKey`, `enumToKeys`, `enumToValues`, `enumToEntries`, `enumToOptions`, `enumValueToKey`, `fromEnum`, `mapEnumToFlags`, `toListItems`, `toNumericListItems`, `getEnumKeyByValue`                                                                                                                                                                                                                                                                                          |
| **iso-date**   | `formatIsoDate`, `isIsoDate`                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **number**     | `isValidNumber`, `toInt`, `isStrictlyNumeric`, `clampValue`, `isValueAtMin`, `isValueAtMax`, `isValueWithinRange`, `roundToStepPrecision`, `snapValueToStep`, `getValuePercent`, `getPercentValue`, `incrementValue`, `decrementValue`                                                                                                                                                                                                                                         |
| **object**     | `ObjectKeys` (type), `objectKeys`, `toKeyValue`, `isPlainObject`                                                                                                                                                                                                                                                                                                                                                                                                               |
| **query**      | `buildQueryString`, `saveBlob`, `saveBlobResponse`, `fileNameFromContentDisposition`, `downloadFile`                                                                                                                                                                                                                                                                                                                                                                           |
| **string**     | `toCamelCase`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **validation** | `emailSchema`, `phoneSchema`, `passwordSchema`, `loginSchema` (Zod); `passwordRules`, `getFailedPasswordRules`                                                                                                                                                                                                                                                                                                                                                                 |

## Usage

```ts
import { buildQueryString, addOrRemove, emailSchema } from "@construkt-kit/utils";
```

## Upgrading from 0.6

- `fromEnum`'s `skip` drops the entries it returns `true` for; it kept only those before

## Upgrading from 0.5

- `toListItems` takes string-keyed maps; use `toNumericListItems` for numeric enums, whose values come back as numbers
- `buildQueryString` writes `Date` values as ISO 8601 UTC and skips invalid ones
- `buildQueryString` numbers array elements without gaps, skipping empty ones: `["", "open"]` gives `[0]=open`
- `saveBlob` revokes the blob URL 40 seconds after the download starts
- `formatDateDefault` and `formatDateRelative` read a date-only string as a local date instead of UTC midnight
- `toCamelCase` splits on spaces, `_`, `-` and case changes: `first_name` → `firstName`, `userID` → `userId`
- `isEnumKey` accepts string-enum keys, and `enumToEntries` keeps every key of an aliased value
