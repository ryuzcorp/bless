// What an engine that may compile while a program runs adds: see pkg/veia/src/builtin/unit.blood.
declare function __ps_compile(source: string, file: string, names?: string[]): unknown;
declare function __ps_cells(count: number): unknown;
declare function __ps_bind(unit: unknown, cell: number, other: unknown, itsCell: number): void;
declare function __ps_cell_get(unit: unknown, cell: number): unknown;
declare function __ps_cell_set(unit: unknown, cell: number, value: unknown): void;
