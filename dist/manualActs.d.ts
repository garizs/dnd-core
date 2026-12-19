export interface ActGuidance {
    mode: "manual" | "choice" | "check";
    hint: string;
    otherReaction?: true;
    extra?: string;
    slots?: true;
    showCost?: true;
}
export declare const actGuidance: Readonly<Record<string, ActGuidance | undefined>>;
export declare const requiresManual: (id: string) => boolean;
export declare const manualAbilityIds: ReadonlySet<string>;
