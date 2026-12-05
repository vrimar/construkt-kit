import { createTsdownConfig } from "@construkt-kit/config/tsdown";

export default createTsdownConfig({ unbundle: true, neverBundle: ["dayjs", "zod"] });
