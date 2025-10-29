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
    deleteAllActas,
    updateActa
} from './actas';

import {
    saveEntregaRetiroActa,
    getEntregaRetiroActas,
    getEntregaRetiroActa,
    updateEntregaRetiroActa
} from './actas-entrega-retiro';

import {
    saveInventarioEquipo,
    getInventarioEquipos,
    updateInventarioEquipo,
    deleteInventarioEquipo,
    importInventarioEquipos,
    findInventarioByCedula,
    findInventarioById,
    deleteMultipleInventarioEquipos
} from './inventory';

import {
    saveMantenimientosBatch,
    getMantenimientosProgramados,
    updateMantenimientoProgramado,
    deleteMantenimientoProgramado,
    scheduleNextMaintenance
} from './maintenance-schedule';

import {
    getPendingOrdersCount,
    getUpcomingMaintenanceCount,
    getPendingRemisionesCount,
    getPendingPrestamosCount,
    getPendingViaticosCount
} from './notifications';

import {
    savePlantaPersonal,
    getPlantaPersonal,
    getPlantaPersonalById,
    updatePlantaPersonal,
    deletePlantaPersonal,
    importPlantaPersonal,
    findPersonalByEmail
} from './planta-personal';

import {
    savePrestamoEquipo,
    getPrestamosEquipos,
    getPrestamosEntregados,
    getPrestamoEquipo,
    updatePrestamoStatus
} from './prestamos';

import {
    saveRemision,
    getRemisiones,
    getRemision,
    updateRemision,
    deleteRemision
} from './remisiones';

import {
    saveSatisfaccionMantenimiento,
    getSatisfaccionSurveys,
    getSatisfaccionMantenimiento,
    getEncuestaPreguntas,
    saveEncuestaPregunta,
    updateEncuestaPregunta,
    deleteEncuestaPregunta
} from './surveys';

import {
    saveTelepresenciaEvent,
    getTelepresenciaEvents,
    updateTelepresenciaEvent,
    deleteTelepresenciaEvent,
    generateIcsFile
} from './telepresencia';

import {
    getUsers,
    getUserProfile,
    updateUserProfileByAdmin,
    findUserByCedula,
    ensureUserProfileExists,
    sendPasswordResetLink,
    deleteUserProfile
} from './users';

import {
    saveViatico,
    getViaticos,
    getPendingViaticos,
    getViatico,
    updateViaticoStatus,
    updateViatico
} from './viaticos';

import {
    uploadPdfAndGetUrl
} from './common';

import {
  saveOrder,
  getOrders,
  getOrder,
  updateOrderStatus,
} from './elab-orders';

import {
  getProducts,
  getProduct,
  saveProduct,
  updateProduct,
  deleteProduct,
} from './elab-products';

import {
    saveInformeTecnico,
    getInformesTecnicos,
    getInformeTecnico
} from './informes-tecnicos';

import {
    markLessonAsCompleted,
    getUserCourseProgress
} from './course-progress';

import {
    saveSupplier,
    getSuppliers,
    deleteSupplier
} from './suppliers';

import {
    getTutorials,
    saveTutorial,
    getTutorialBySlug,
    deleteTutorial
} from './tutorials';

import {
    getPresentations,
    savePresentation,
    getPresentationBySlug,
    deletePresentation
} from './presentations';

// Export all functions
export {
    saveActa,
    getActas,
    getActa,
    findLatestActaBySerial,
    findActas,
    deleteAllActas,
    updateActa,
    saveEntregaRetiroActa,
    getEntregaRetiroActas,
    getEntregaRetiroActa,
    updateEntregaRetiroActa,
    saveInventarioEquipo,
    getInventarioEquipos,
    updateInventarioEquipo,
    deleteInventarioEquipo,
    deleteMultipleInventarioEquipos,
    importInventarioEquipos,
    findInventarioByCedula,
    findInventarioById,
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
    saveSupplier,
    getSuppliers,
    deleteSupplier,
    getTutorials,
    saveTutorial,
    getTutorialBySlug,
    deleteTutorial,
    getPresentations,
    savePresentation,
    getPresentationBySlug,
    deletePresentation
};
