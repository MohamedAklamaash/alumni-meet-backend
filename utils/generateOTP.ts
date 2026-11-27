import { randomInt } from "crypto";

export const GenerateOTP = (): string => randomInt(0, 10000).toString().padStart(4, "0");
