export declare function getOutletMenu(outletId: string): Promise<({
    choices: {
        id: string;
        menuItemId: string;
        name: string;
        extraPrice: import("@prisma/client-runtime-utils").Decimal;
    }[];
    portions: ({
        prices: ({
            outlet: {
                id: string;
                name: string;
                createdAt: Date;
            };
        } & {
            id: string;
            menuItemId: string;
            outletId: string;
            portionId: string;
            seatingArea: import("@prisma/client").$Enums.SeatingArea;
            price: import("@prisma/client-runtime-utils").Decimal;
        })[];
    } & {
        id: string;
        name: string;
        menuItemId: string;
    })[];
    station: {
        id: string;
        name: string;
    };
    timeSlots: {
        id: string;
        menuItemId: string;
        name: string;
        startTime: string;
        endTime: string;
    }[];
} & {
    id: string;
    code: string;
    name: string;
    category: string;
    stationId: string;
    active: boolean;
    sourceRemark: string | null;
    createdAt: Date;
    updatedAt: Date;
})[]>;
export declare function getMenuItemById(id: string): Promise<({
    choices: {
        id: string;
        menuItemId: string;
        name: string;
        extraPrice: import("@prisma/client-runtime-utils").Decimal;
    }[];
    portions: ({
        prices: ({
            outlet: {
                id: string;
                name: string;
                createdAt: Date;
            };
        } & {
            id: string;
            menuItemId: string;
            outletId: string;
            portionId: string;
            seatingArea: import("@prisma/client").$Enums.SeatingArea;
            price: import("@prisma/client-runtime-utils").Decimal;
        })[];
    } & {
        id: string;
        name: string;
        menuItemId: string;
    })[];
    station: {
        id: string;
        name: string;
    };
    timeSlots: {
        id: string;
        menuItemId: string;
        name: string;
        startTime: string;
        endTime: string;
    }[];
} & {
    id: string;
    code: string;
    name: string;
    category: string;
    stationId: string;
    active: boolean;
    sourceRemark: string | null;
    createdAt: Date;
    updatedAt: Date;
}) | null>;
