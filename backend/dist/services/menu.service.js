"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOutletMenu = getOutletMenu;
exports.getMenuItemById = getMenuItemById;
const prisma_1 = __importDefault(require("../config/prisma"));
async function getOutletMenu(outletId) {
    return prisma_1.default.menuItem.findMany({
        where: {
            active: true,
            prices: {
                some: { outletId }
            }
        },
        include: {
            station: true,
            portions: {
                include: {
                    prices: {
                        where: { outletId },
                        include: {
                            outlet: true
                        }
                    }
                }
            },
            choices: true,
            timeSlots: true
        },
        orderBy: {
            name: "asc"
        }
    });
}
async function getMenuItemById(id) {
    return prisma_1.default.menuItem.findUnique({
        where: { id },
        include: {
            station: true,
            portions: {
                include: {
                    prices: {
                        include: {
                            outlet: true
                        }
                    }
                }
            },
            choices: true,
            timeSlots: true
        }
    });
}
//# sourceMappingURL=menu.service.js.map