// Offline stand-in for the installed shipping SDK.
export const carrier = {
  async ship(reservation) {
    return { tracking: reservation.id };
  },
};
