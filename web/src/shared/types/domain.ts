

export type UserRole = "client" | "provider" | "admin";
export type UserStatus = "active" | "pending" | "suspended";

export interface UserAccount {
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface ClientProfile {
  firstName: string;
  lastName: string;
  phone: string;
  state: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export type ProviderApprovalStatus =
  | "under_review"
  | "approved"
  | "rejected"
  | "changes_requested";

export type ProviderDocumentKind = "identity" | "business_proof";

export interface ProviderDocument {
  kind: ProviderDocumentKind;
  fileName: string;
  contentType: string;
  size: number;
  storagePath: string;
}

export interface ProviderProfile {
  professionalProfileId: string | null;
  responsibleName: string;
  displayName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  vehicleTypeIds: string[];
  specialtyIds: string[];
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface VehicleType {
  id: string;
  name: string;
}

export interface Specialty {
  id: string;
  name: string;
  active: boolean;
}

export interface Vehicle {
  id: string;
  clientId: string;
  vehicleTypeId: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
}

export interface AvailabilitySlot {
  id: string;
  providerId: string;
  startsAt: Date;
  endsAt: Date;
  status: "open" | "booked" | "blocked";
}

export interface Appointment {
  id: string;
  clientId: string;
  providerId: string;
  vehicleId: string;
  specialtyId: string;
  requestedStart: Date;
  requestedEnd: Date;
  status: "requested" | "confirmed" | "completed" | "cancelled";
  description: string;
  createdAt: Date;
}

export interface Review {
  id: string;
  appointmentId: string;
  clientId: string;
  providerId: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: Date;
}
