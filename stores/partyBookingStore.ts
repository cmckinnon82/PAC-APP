import { create } from "zustand";
import type {
  PartyPackage,
  PartyAddOn,
  PartyTimeSlot,
  SelectedAddOn,
} from "@/types/api";

interface PartyBookingState {
  selectedPackage: PartyPackage | null;
  selectedDate: string | null;
  selectedTimeSlot: PartyTimeSlot | null;
  guestCount: number;
  selectedAddOns: SelectedAddOn[];
  
  childName: string;
  childAge: number | null;
  customerName: string;
  contactEmail: string;
  contactPhone: string;
  notes: string;
  formData: Record<string, string>;

  setPackage: (pkg: PartyPackage | null) => void;
  setDate: (date: string | null) => void;
  setTimeSlot: (slot: PartyTimeSlot | null) => void;
  setGuestCount: (count: number) => void;
  
  addAddOn: (addOn: PartyAddOn, quantity?: number) => void;
  removeAddOn: (addOnId: number) => void;
  updateAddOnQuantity: (addOnId: number, quantity: number) => void;
  
  setChildName: (name: string) => void;
  setChildAge: (age: number | null) => void;
  setCustomerName: (name: string) => void;
  setContactEmail: (email: string) => void;
  setContactPhone: (phone: string) => void;
  setNotes: (notes: string) => void;
  setFormField: (name: string, value: string) => void;
  
  getTotal: () => number;
  getDepositAmount: () => number;
  reset: () => void;
}

const initialState = {
  selectedPackage: null,
  selectedDate: null,
  selectedTimeSlot: null,
  guestCount: 10,
  selectedAddOns: [],
  childName: "",
  childAge: null,
  customerName: "",
  contactEmail: "",
  contactPhone: "",
  notes: "",
  formData: {},
};

export const usePartyBookingStore = create<PartyBookingState>((set, get) => ({
  ...initialState,

  setPackage: (pkg) => {
    const current = get().selectedPackage;
    if (current?.id !== pkg?.id) {
      set({
        selectedPackage: pkg,
        selectedDate: null,
        selectedTimeSlot: null,
        guestCount: pkg?.minGuests || 10,
        selectedAddOns: [],
      });
    } else {
      set({ selectedPackage: pkg });
    }
  },
  setDate: (date) => set({ selectedDate: date, selectedTimeSlot: null }),
  setTimeSlot: (slot) => set({ selectedTimeSlot: slot }),
  setGuestCount: (count) => set({ guestCount: count }),

  addAddOn: (addOn, quantity = 1) => {
    const current = get().selectedAddOns;
    const existing = current.find((a) => a.id === addOn.id);
    if (existing) {
      set({
        selectedAddOns: current.map((a) =>
          a.id === addOn.id
            ? { ...a, quantity: a.quantity + quantity, totalPrice: (a.quantity + quantity) * addOn.price }
            : a
        ),
      });
    } else {
      set({
        selectedAddOns: [
          ...current,
          {
            id: addOn.id,
            name: addOn.name,
            price: addOn.price,
            quantity,
            totalPrice: quantity * addOn.price,
          },
        ],
      });
    }
  },

  removeAddOn: (addOnId) => {
    set({
      selectedAddOns: get().selectedAddOns.filter((a) => a.id !== addOnId),
    });
  },

  updateAddOnQuantity: (addOnId, quantity) => {
    if (quantity <= 0) {
      get().removeAddOn(addOnId);
      return;
    }
    set({
      selectedAddOns: get().selectedAddOns.map((a) =>
        a.id === addOnId
          ? { ...a, quantity, totalPrice: quantity * a.price }
          : a
      ),
    });
  },

  setChildName: (name) => set({ childName: name }),
  setChildAge: (age) => set({ childAge: age }),
  setCustomerName: (name) => set({ customerName: name }),
  setContactEmail: (email) => set({ contactEmail: email }),
  setContactPhone: (phone) => set({ contactPhone: phone }),
  setNotes: (notes) => set({ notes: notes }),
  setFormField: (name, value) =>
    set({ formData: { ...get().formData, [name]: value } }),

  getTotal: () => {
    const pkg = get().selectedPackage;
    const addOns = get().selectedAddOns;
    const packagePrice = pkg?.price || 0;
    const addOnsTotal = addOns.reduce((sum, a) => sum + a.totalPrice, 0);
    return packagePrice + addOnsTotal;
  },

  getDepositAmount: () => {
    return Math.ceil(get().getTotal() * 0.5);
  },

  reset: () => set(initialState),
}));
