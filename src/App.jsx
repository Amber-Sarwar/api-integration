import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Provider, useDispatch, useSelector } from "react-redux";
import { configureStore, createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import './App.css'

// ---------------------- Async thunks ----------------------
export const fetchUsers = createAsyncThunk("users/fetchUsers", async () => {
  const res = await fetch("https://jsonplaceholder.typicode.com/users");
  if (!res.ok) throw new Error("Failed to fetch users");
  return res.json();
});

export const createUser = createAsyncThunk("users/createUser", async (user) => {
  const res = await fetch("https://jsonplaceholder.typicode.com/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(user),
  });
  return res.json();
});

export const updateUser = createAsyncThunk("users/updateUser", async ({ id, user }) => {
  const res = await fetch(`https://jsonplaceholder.typicode.com/users/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(user),
  });
  return res.json();
});

export const deleteUser = createAsyncThunk("users/deleteUser", async (id) => {
  await fetch(`https://jsonplaceholder.typicode.com/users/${id}`, { method: "DELETE" });
  return id;
});

// ---------------------- Slice ----------------------
const usersSlice = createSlice({
  name: "users",
  initialState: { items: [], status: "idle", error: null },
  reducers: {
    addLocally(state, action) {
      state.items.unshift(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => { state.status = "loading"; })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message;
      })
      .addCase(createUser.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        const idx = state.items.findIndex((u) => u.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.items = state.items.filter((u) => u.id !== action.payload);
      });
  },
});

const { addLocally } = usersSlice.actions;
const store = configureStore({ reducer: { users: usersSlice.reducer } });

// ---------------------- User Modal ----------------------
function UserModal({ open, onClose, initial = null, onSave }) {
  const [form, setForm] = useState(
    initial || { name: "", username: "", email: "", phone: "", website: "" }
  );

  useEffect(() => {
    setForm(initial || { name: "", username: "", email: "", phone: "", website: "" });
  }, [initial, open]);

  if (!open) return null;

  function change(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  function submit(e) {
    e.preventDefault();
    onSave(form);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-lg p-6 z-10">
        <h3 className="text-xl text-center font-semibold mb-4">
          {initial ? "Edit User" : "Add User"}
        </h3>
        <form onSubmit={submit} className="space-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gaborder border-gray-400 p-3">
            <input required name="name" value={form.name} onChange={change} placeholder="Full name" className="input" />
            <input required name="username" value={form.username} onChange={change} placeholder="Username" className="input" />
            <input required name="email" value={form.email} onChange={change} placeholder="Email" className="input" />
            <input name="phone" value={form.phone} onChange={change} placeholder="Phone" className="input" />
            <input name="website" value={form.website} onChange={change} placeholder="Website" className="input" />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="bg-white p-4  text-black px-5 border border-black">Cancel</button>
            <button type="submit" className="bg-blue-600 p-4  text-white px-5 ">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------------------- Main UI ----------------------
function AppInner() {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector((s) => s.users);
  const [isModalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [viewing, setViewing] = useState(null);

  useEffect(() => { dispatch(fetchUsers()); }, [dispatch]);

  async function handleAdd(user) {
    const localId = Date.now();
    dispatch(addLocally({ ...user, id: localId }));
    setModalOpen(false);
    try { await dispatch(createUser(user)).unwrap(); } catch (err) { console.error(err); }
  }

  async function handleUpdate(user) {
    setModalOpen(false);
    try { await dispatch(updateUser({ id: editing.id, user })).unwrap(); setEditing(null); }
    catch (err) { console.error(err); }
  }

  async function handleDelete(id) {
    setConfirmDelete(null);
    try { await dispatch(deleteUser(id)).unwrap(); }
    catch (err) { console.error(err); }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 w-screen">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-green-800">Student Dashboard</h1>
          <button
            className="bg-blue-900 p-4  text-white px-5"
            onClick={() => { setEditing(null); setModalOpen(true); }}
          >
            + Add User
          </button>
        </header>

        <section className="bg-white  shadow">
          {status === "loading" && <p>Loading users…</p>}
          {status === "failed" && <p className="text-red-600">{error}</p>}

            <table className="w-full table-auto text-left border-collapse border border-gray-400">
              <thead>
                <tr className="text-sm text-gray-500">
                  <th className="border border-gray-400 p-3 text-blue-800 text-lg">Name</th>
                  <th className="border border-gray-400 p-3 text-green-800 text-lg">Username</th>
                  <th className="border border-gray-400 p-3 text-blue-300 text-lg">Email</th>
                  <th className="border border-gray-400 p-3 text-yellow-400 text-lg">Phone</th>
                  <th className="border border-gray-400 p-3 text-lg">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u, i) => (
                  <tr key={u.id} className={i % 2 === 0 ? "bg-gray-100" : "bg-sky-100"}>
                    <td className="border border-gray-400 p-3">{u.name}</td>
                    <td className="border border-gray-400 p-3">{u.username}</td>
                    <td className="border border-gray-400 p-3">{u.email}</td>
                    <td className="border border-gray-400 p-3">{u.phone}</td>
                    <td className="border border-gray-400 p-3 flex gap-2">
                      <button className="bg-blue-500 p-4  text-white px-5" onClick={() => setViewing(u)}>View</button>
                      <button className="bg-blue-800 p-4  text-white px-5" onClick={() => { setEditing(u); setModalOpen(true); }}>Edit</button>
                      <button className="bg-red-500 p-4  text-white px-5" onClick={() => setConfirmDelete(u.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
        </section>

        {/* Delete confirmation */}
        {confirmDelete && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/30" onClick={() => setConfirmDelete(null)} />
            <div className="relative bg-white rounded-lg shadow p-6 z-10 w-full max-w-md">
              <h4 className="text-lg font-semibold mb-3">Confirm Delete</h4>
              <p className="mb-4">Are you sure you want to delete this user?</p>
              <div className="flex justify-end gap-2">
                <button className="bg-white p-4  text-black px-5 border border-black" onClick={() => setConfirmDelete(null)}>Cancel</button>
                <button className="bg-red-400 p-4  text-white " onClick={() => handleDelete(confirmDelete)}>Delete</button>
              </div>
            </div>
          </div>
        )}

        {/* View user modal */}
        {viewing && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4 ">
            <div className="fixed inset-0 bg-black/30" onClick={() => setViewing(null)} />
            <div className="relative bg-white rounded-lg shadow p-6 z-10 w-full max-w-xl bg-black text-white px-30 modal">
              <h4 className="text-5xl font-bold mb-3 text-center text-green-600">Student Details</h4>
              <p className="p-3 w-full text-4xl"><strong>Name:</strong> {viewing.name}</p>
              <p className="p-3 w-full"><strong>Username:</strong> {viewing.username}</p>
              <p className="p-3 w-full"><strong>Email:</strong> {viewing.email}</p>
              <p className="p-3 w-full"><strong>Phone:</strong> {viewing.phone}</p>
              <p className="p-3 w-full"><strong>Website:</strong> {viewing.website}</p>
              <div className="flex justify-end mt-4">
                <button className="bg-white p-4  text-black px-5 border border-black" onClick={() => setViewing(null)}>Close</button>
              </div>
            </div>
          </div>
        )}

        <UserModal
          open={isModalOpen}
          onClose={() => { setModalOpen(false); setEditing(null); }}
          initial={editing}
          onSave={(form) => (editing ? handleUpdate(form) : handleAdd(form))}
        />
      </div>

    </div>
  );
}

// ---------------------- Wrap with Provider ----------------------
export default function App() {
  return (
    <Provider store={store}>
      <AppInner />
    </Provider>
  );
}

// ---------------------- Mount ----------------------
if (typeof document !== "undefined") {
  const rootEl = document.getElementById("root");
  if (rootEl) createRoot(rootEl).render(<App />);
}
