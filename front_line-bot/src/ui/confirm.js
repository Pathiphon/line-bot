import Swal from "sweetalert2";

// Asks before deleting: red deletes, grey goes back, the same on every screen. Resolves to true or false.
export const confirmDelete = (c, { title, text, ok }) =>
  Swal.fire({
    icon: "warning",
    title,
    text,
    showCancelButton: true,
    confirmButtonColor: "#e5484d",
    cancelButtonColor: "#5b6b81",
    confirmButtonText: ok || c("delete"),
    cancelButtonText: c("cancel"),
  }).then((r) => r.isConfirmed);
