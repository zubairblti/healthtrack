import { z } from "zod";

export const optionalText = (max: number) => z.string().trim().max(max).transform((value) => value || null);

export const calendarDate = z.iso.date().transform((value) => new Date(`${value}T00:00:00.000Z`));
