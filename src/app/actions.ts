
'use server';

// This file is the single source of truth for all server actions.
// It imports functions from the modular action files in /lib/actions
// and re-exports them for consistent use throughout the application.

import {
    saveActa,
    getActas,
    getActa,
    findLatestActaBySerial,
    findActas,
    deleteAllActas
} from '@/lib/actions/actas';

import {
    saveEntregaRetiroActa,
    getEntregaRetiroActas,
    getEntregaRetiroActa,
    updateEntregaRetiroActa
} from '@/lib/actions/actas-entrega-retiro';

import {
    saveInventarioEquipo,
    getInventarioEquipos,
    updateInventarioEquipo,
    deleteInventarioEquipo,
    importInventarioEquipos,
    findInventarioByCedula
} from '@/lib/actions/inventory';

import {
    saveMantenimientosBatch,
    getMantenimientosProgramados,
    updateMantenimientoProgramado,
    deleteMantenimientoProgramado,
    scheduleNextMaintenance
} from '@/lib/actions/maintenance-schedule';

import {
    getPendingOrdersCount,
    getUpcomingMaintenanceCount,
    getPendingRemisionesCount,
    getPendingPrestamosCount,
    getPendingViaticosCount
} from '@/lib/actions/notifications';

import {
    savePlantaPersonal,
    getPlantaPersonal,
    getPlantaPersonalById,
    updatePlantaPersonal,
    deletePlantaPersonal,
    importPlantaPersonal,
    findPersonalByEmail
} from '@/lib/actions/planta-personal';

import {
    savePrestamoEquipo,
    getPrestamosEquipos,
    getPrestamosEntregados,
    getPrestamoEquipo,
    updatePrestamoStatus
} from '@/lib/actions/prestamos';

import {
    saveRemision,
    getRemisiones,
    getRemision,
    updateRemision,
    deleteRemision
} from '@/lib/actions/remisiones';

import {
    saveSatisfaccionMantenimiento,
    getSatisfaccionSurveys,
    getSatisfaccionMantenimiento,
    getEncuestaPreguntas,
    saveEncuestaPregunta,
    updateEncuestaPregunta,
    deleteEncuestaPregunta
} from '@/lib/actions/surveys';

import {
    saveTelepresenciaEvent,
    getTelepresenciaEvents,
    updateTelepresenciaEvent,
    deleteTelepresenciaEvent,
    generateIcsFile
} from '@/lib/actions/telepresencia';

import {
    getUsers,
    getUserProfile,
    updateUserProfileByAdmin,
    findUserByCedula,
    ensureUserProfileExists,
    sendPasswordResetLink,
    deleteUserProfile
} from '@/lib/actions/users';

import {
    saveViatico,
    getViaticos,
    getPendingViaticos,
    getViatico,
    updateViaticoStatus,
    updateViatico
} from '@/lib/actions/viaticos';

import {
    uploadPdfAndGetUrl
} from '@/lib/actions/common';

import {
  saveOrder,
  getOrders,
  getOrder,
  updateOrderStatus,
} from '@/lib/actions/elab-orders';

import {
  getProducts,
  getProduct,
  saveProduct,
  updateProduct,
  deleteProduct,
} from '@/lib/actions/elab-products';

import {
    saveInformeTecnico,
    getInformesTecnicos,
    getInformeTecnico
} from '@/lib/actions/informes-tecnicos';

import {
    markLessonAsCompleted,
    getUserCourseProgress
} from '@/lib/actions/course-progress';

import { 
    saveInventarioProducto, 
    getInventarioProductos 
} from '@/lib/actions/admin-inventory';

// Export all functions
export {
    saveActa,
    getActas,
    getActa,
    findLatestActaBySerial,
    findActas,
    deleteAllActas,
    saveEntregaRetiroActa,
    getEntregaRetiroActas,
    getEntregaRetiroActa,
    updateEntregaRetiroActa,
    saveInventarioEquipo,
    getInventarioEquipos,
    updateInventarioEquipo,
    deleteInventarioEquipo,
    importInventarioEquipos,
    findInventarioByCedula,
    saveMantenimientosBatch,
    getMantenimientosProgramados,
    updateMantenimientoProgramado,
    deleteMantenimientoProgramado,
    scheduleNextMaintenance,
    getPendingOrdersCount,
    getUpcomingMaintenanceCount,
    getPendingRemisionesCount,
    getPendingPrestamosCount,
    getPendingViaticosCount,
    savePlantaPersonal,
    getPlantaPersonal,
    getPlantaPersonalById,
    updatePlantaPersonal,
    deletePlantaPersonal,
    importPlantaPersonal,
    findPersonalByEmail,
    savePrestamoEquipo,
    getPrestamosEquipos,
    getPrestamosEntregados,
    getPrestamoEquipo,
    updatePrestamoStatus,
    saveRemision,
    getRemisiones,
    getRemision,
    updateRemision,
    deleteRemision,
    saveSatisfaccionMantenimiento,
    getSatisfaccionSurveys,
    getSatisfaccionMantenimiento,
    getEncuestaPreguntas,
    saveEncuestaPregunta,
    updateEncuestaPregunta,
    deleteEncuestaPregunta,
    saveTelepresenciaEvent,
    getTelepresenciaEvents,
    updateTelepresenciaEvent,
    deleteTelepresenciaEvent,
    generateIcsFile,
    getUsers,
    getUserProfile,
    updateUserProfileByAdmin,
    findUserByCedula,
    ensureUserProfileExists,
    sendPasswordResetLink,
    deleteUserProfile,
    saveViatico,
    getViaticos,
    getPendingViaticos,
    getViatico,
    updateViaticoStatus,
    updateViatico,
    uploadPdfAndGetUrl,
    saveOrder,
    getOrders,
    getOrder,
    updateOrderStatus,
    getProducts,
    getProduct,
    saveProduct,
    updateProduct,
    deleteProduct,
    saveInformeTecnico,
    getInformesTecnicos,
    getInformeTecnico,
    markLessonAsCompleted,
    getUserCourseProgress,
    saveInventarioProducto, 
    getInventarioProductos
};
