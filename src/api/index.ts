/**
 * Point d'entrée unique pour toutes les APIs.
 * Import : import { studentsApi, gradesApi, ... } from "@/api";
 */

export { studentsApi } from "./studentsApi";
export { gradesApi } from "./gradesApi";
export { subjectsApi } from "./subjectsApi";
export { attendanceApi } from "./attendanceApi";
export { authApi } from "./authApi";
export { teachersApi } from "./teachersApi";
export { notificationsApi } from "./notificationsApi";

export { announcementsApi } from "./announcementsApi";
export { libraryApi } from "./libraryApi";
export { evaluationDocsApi } from "./evaluationDocsApi";
export { globalNotificationsApi } from "./globalNotificationsApi";
export { paymentsApi } from "./paymentsApi";
export { evaluationsApi } from "./evaluationsApi";
export { academicYearsApi } from "./academicYearsApi";
export { levelsApi } from "./levelsApi";
export { schedulesApi } from "./schedulesApi";
export { deliberationsApi } from "./deliberationsApi";
export { messagingApi } from "./messagingApi";

export type * from "./types";
