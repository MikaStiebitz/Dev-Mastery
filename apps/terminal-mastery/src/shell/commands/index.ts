import type { NativeCommand } from "../types";
import { ARCHIVE_COMMANDS } from "./archive";
import { AWK_COMMANDS } from "./awk";
import { FILE_COMMANDS } from "./files";
import { SYSTEM_COMMANDS } from "./system";
import { TEXT_COMMANDS } from "./text";

/** Every program the simulator knows by name; the filesystem holds an ELF stub for each in /usr/bin. */
export const NATIVE_COMMANDS: Record<string, NativeCommand> = {
    ...FILE_COMMANDS,
    ...TEXT_COMMANDS,
    ...AWK_COMMANDS,
    ...SYSTEM_COMMANDS,
    ...ARCHIVE_COMMANDS,
};
