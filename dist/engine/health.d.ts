export declare function healthPreview(hp: {
    current: number;
    temp: number;
    max: number;
}, kind: "temp" | "heal" | "damage", n: number): {
    current: number;
    max: number;
    temp: number;
} | undefined;
