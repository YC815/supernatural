import { customType } from 'drizzle-orm/sqlite-core'

/** JSON 欄位：寫入時 stringify，讀出時 parse，型別由泛型指定。所有表共用這一個編解碼。 */
export const json = <T>(name: string) =>
  customType<{ data: T; driverData: string }>({
    dataType: () => 'text',
    toDriver: (value) => JSON.stringify(value),
    fromDriver: (value) => JSON.parse(value) as T,
  })(name)
