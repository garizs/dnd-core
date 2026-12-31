// Tests of one area run on a copy built beside dist, the full run on dist itself.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const folder = process.env.UI_DIST ? resolve(process.env.UI_DIST) : resolve(import.meta.dirname, "../dist");

/** A module of the built package by its public name: load("table/Sign"). */
export const load = name => import(pathToFileURL(resolve(folder, name + ".js")).href);
