/**
 * Instructions in a prayer's text ("גברים אומרים:", "(עונים: אמן)") are marked in the texts with `~…~` (issue #29),
 * so the reader can style them apart. The texts were marked when they were made (see `tools/instructions.ts`).
 */

export const INSTRUCTION_MARK = '~';

export interface TextPart {
    readonly text: string;
    readonly isInstruction: boolean;
}

/** `text` marked as an instruction, for instructions the code puts together. */
export function instruction(text: string): string {
    return INSTRUCTION_MARK + text + INSTRUCTION_MARK;
}

/** `text` in parts, its marked instructions apart and without their marks. */
export function instructionParts(text: string): TextPart[] {
    if (!text.includes(INSTRUCTION_MARK)) {
        return [{ text, isInstruction: false }];
    }
    return text
        .split(INSTRUCTION_MARK)
        .map((part, index) => ({ text: part, isInstruction: index % 2 === 1 }))
        .filter((part) => part.text);
}

/** `text` without its instruction marks. */
export function withoutInstructionMarks(text: string): string {
    return text.replaceAll(INSTRUCTION_MARK, '');
}
