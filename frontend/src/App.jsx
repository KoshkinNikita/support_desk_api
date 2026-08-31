import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

function App() {
  const [tickets, setTickets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [isCommentsLoading, setIsCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState("");

  const [commentText, setCommentText] = useState("");
  const [isCommentSubmitting, setIsCommentSubmitting] = useState(false);

  const [selectedStatus, setSelectedStatus] = useState("");

  const [editingTicketId, setEditingTicketId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [token, setToken] = useState(
  localStorage.getItem("access_token") ?? "",
);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    async function loadTickets() {
      try {
        const query = selectedStatus
  ? `?status=${selectedStatus}`
  : "";

const response = await fetch(`${API_URL}/tickets${query}`);

        if (!response.ok) {
          throw new Error("Не удалось загрузить обращения");
        }

        const data = await response.json();
        setTickets(data);
      } catch {
        setError("Не удалось соединиться с API");
      } finally {
        setIsLoading(false);
      }
    }

    loadTickets();
  }, [selectedStatus]);

  useEffect(() => {
    if (!selectedTicket) {
      setComments([]);
      return;
    }

    async function loadComments() {
      setIsCommentsLoading(true);
      setCommentsError("");

      try {
        const response = await fetch(
          `${API_URL}/tickets/${selectedTicket.id}/comments`,
        );

        if (!response.ok) {
          throw new Error("Не удалось загрузить комментарии");
        }

        const data = await response.json();
        setComments(data);
      } catch {
        setCommentsError("Не удалось загрузить комментарии");
      } finally {
        setIsCommentsLoading(false);
      }
    }

    loadComments();
  }, [selectedTicket]);

  useEffect(() => {
  if (!token) {
    setCurrentUser(null);
    return;
  }

  async function loadCurrentUser() {
    try {
      const response = await fetch(`${API_URL}/users/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Не удалось получить пользователя");
      }

      const user = await response.json();
      setCurrentUser(user);
    } catch {
      localStorage.removeItem("access_token");
      setToken("");
      setCurrentUser(null);
    }
  }

  loadCurrentUser();
}, [token]);

  function getAuthHeaders() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError("");

    try {
      const response = await fetch(`${API_URL}/tickets`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title,
          description,
        }),
      });

      if (!response.ok) {
        throw new Error("Не удалось создать обращение");
      }

      const newTicket = await response.json();

      setTickets((currentTickets) => [newTicket, ...currentTickets]);
      setTitle("");
      setDescription("");
    } catch {
      setFormError("Не удалось создать обращение");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusChange(ticketId, status) {
    try {
      const response = await fetch(
        `${API_URL}/tickets/${ticketId}/status`,
        {
          method: "PATCH",
          headers: getAuthHeaders(),
          body: JSON.stringify({ status }),
        },
      );

      if (!response.ok) {
        throw new Error("Не удалось изменить статус");
      }

      const updatedTicket = await response.json();

      setTickets((currentTickets) =>
        currentTickets.map((ticket) =>
          ticket.id === updatedTicket.id ? updatedTicket : ticket,
        ),
      );

      setSelectedTicket((currentTicket) =>
        currentTicket?.id === updatedTicket.id
          ? updatedTicket
          : currentTicket,
      );
    } catch {
      alert("Не удалось изменить статус");
    }
  }

  async function handleDelete(ticketId) {
    const isConfirmed = window.confirm(
      "Удалить это обращение?",
    );

    if (!isConfirmed) {
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/tickets/${ticketId}`,
        {
          method: "DELETE",
        },
      );

      if (!response.ok) {
        throw new Error("Не удалось удалить обращение");
      }

      setTickets((currentTickets) =>
        currentTickets.filter((ticket) => ticket.id !== ticketId),
      );

      if (selectedTicket?.id === ticketId) {
        setSelectedTicket(null);
      }
    } catch {
      alert("Не удалось удалить обращение");
    }
  }

  async function handleCommentSubmit(event) {
    event.preventDefault();
    setIsCommentSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL}/tickets/${selectedTicket.id}/comments`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            text: commentText,
          }),
        },
      );

      if (!response.ok) {
        throw new Error("Не удалось создать комментарий");
      }

      const newComment = await response.json();

      setComments((currentComments) => [
        ...currentComments,
        newComment,
      ]);
      setCommentText("");
    } finally {
      setIsCommentSubmitting(false);
    }
  }

  function startEditing(ticket) {
  setEditingTicketId(ticket.id);
  setEditTitle(ticket.title);
  setEditDescription(ticket.description);
}

async function handleEditSubmit(event, ticketId) {
  event.preventDefault();

  try {
    const response = await fetch(
      `${API_URL}/tickets/${ticketId}`,
      {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
        }),
      },
    );

    if (!response.ok) {
      throw new Error("Не удалось изменить обращение");
    }

    const updatedTicket = await response.json();

    setTickets((currentTickets) =>
      currentTickets.map((ticket) =>
        ticket.id === updatedTicket.id ? updatedTicket : ticket,
      ),
    );

    setSelectedTicket((currentTicket) =>
      currentTicket?.id === updatedTicket.id
        ? updatedTicket
        : currentTicket,
    );

    setEditingTicketId(null);
  } catch {
    alert("Не удалось изменить обращение");
  }
}

async function handleLogin(event) {
  event.preventDefault();
  setIsLoggingIn(true);
  setLoginError("");

  try {
    const response = await fetch(`${API_URL}/users/login`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        username: loginUsername,
        password: loginPassword,
      }),
    });

    if (!response.ok) {
      throw new Error("Неверное имя пользователя или пароль");
    }

    const data = await response.json();

    localStorage.setItem("access_token", data.access_token);
    setToken(data.access_token);
    setLoginPassword("");
  } catch {
    setLoginError("Неверное имя пользователя или пароль");
  } finally {
    setIsLoggingIn(false);
  }
}

    function handleLogout() {
        localStorage.removeItem("access_token");
        setToken("");
        setCurrentUser(null);
}

  if (isLoading) {
    return <p>Загружаем обращения...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <main>
      <h1>Support Desk</h1>
      {!token ? (
  <form className="auth-form" onSubmit={handleLogin}>
    <h2>Вход</h2>

    <label>
      Имя пользователя
      <input
        value={loginUsername}
        onChange={(event) =>
          setLoginUsername(event.target.value)
        }
        required
      />
    </label>

    <label>
      Пароль
      <input
        type="password"
        value={loginPassword}
        onChange={(event) =>
          setLoginPassword(event.target.value)
        }
        required
      />
    </label>

    {loginError && <p>{loginError}</p>}

    <button disabled={isLoggingIn}>
      {isLoggingIn ? "Входим..." : "Войти"}
    </button>
  </form>
) : (
  <div className="auth-message">
    <p>
      Вы вошли как{" "}
      <strong>
        {currentUser?.username ?? "загружаем..."}
      </strong>
      {" · "}
      {currentUser?.role === "employee"
        ? "сотрудник"
        : "клиент"}
    </p>

    <button type="button" onClick={handleLogout}>
      Выйти
    </button>
  </div>
)}
      <label className="filter-control">
  Фильтр по статусу
  <select
    value={selectedStatus}
    onChange={(event) => setSelectedStatus(event.target.value)}
  >
    <option value="">Все обращения</option>
    <option value="new">Новые</option>
    <option value="in_progress">В работе</option>
    <option value="resolved">Решённые</option>
  </select>
</label>

      <form className="ticket-form" onSubmit={handleSubmit}>
        <h2>Новое обращение</h2>

        <label>
          Заголовок
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </label>

        <label>
          Описание
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            required
          />
        </label>

        {formError && <p>{formError}</p>}

        <button disabled={isSubmitting}>
          {isSubmitting ? "Отправляем..." : "Создать обращение"}
        </button>
      </form>

      {tickets.length === 0 ? (
        <p>Обращений пока нет.</p>
      ) : (
        <ul>
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <h2>{ticket.title}</h2>
              <p>{ticket.description}</p>
              <p>Статус: {ticket.status}</p>
            {currentUser?.role === "employee" && (
              <label className="status-control">
                Изменить статус
                <select
                  value={ticket.status}
                  onChange={(event) =>
                    handleStatusChange(
                      ticket.id,
                      event.target.value,
                    )
                  }
                >
                  <option value="new">Новое</option>
                  <option value="in_progress">В работе</option>
                  <option value="resolved">Решено</option>
                </select>
              </label>
              )}

              {editingTicketId === ticket.id ? (
  <form
    className="edit-form"
    onSubmit={(event) => handleEditSubmit(event, ticket.id)}
  >
    <label>
      Заголовок
      <input
        value={editTitle}
        onChange={(event) => setEditTitle(event.target.value)}
        required
      />
    </label>

    <label>
      Описание
      <textarea
        value={editDescription}
        onChange={(event) =>
          setEditDescription(event.target.value)
        }
        required
      />
    </label>

    <div className="edit-actions">
      <button type="submit">Сохранить</button>

      <button
        type="button"
        onClick={() => setEditingTicketId(null)}
      >
        Отмена
      </button>
    </div>
  </form>
) : (
  <button
    className="edit-button"
    onClick={() => startEditing(ticket)}
  >
    Редактировать
  </button>
)}

              <button
                className="details-button"
                onClick={() => setSelectedTicket(ticket)}
              >
                Открыть
              </button>

              <button
                className="delete-button"
                onClick={() => handleDelete(ticket.id)}
              >
                Удалить
              </button>

              {selectedTicket?.id === ticket.id && (
                <section className="ticket-details">
                  <button onClick={() => setSelectedTicket(null)}>
                    Закрыть
                  </button>

                  <h2>{selectedTicket.title}</h2>
                  <p>{selectedTicket.description}</p>
                  <p>Статус: {selectedTicket.status}</p>

                  <section className="comments">
                    <h3>Комментарии</h3>

                    <form onSubmit={handleCommentSubmit}>
                      <textarea
                        value={commentText}
                        onChange={(event) =>
                          setCommentText(event.target.value)
                        }
                        placeholder="Напишите комментарий"
                        required
                      />

                      <button disabled={isCommentSubmitting}>
                        {isCommentSubmitting
                          ? "Отправляем..."
                          : "Добавить комментарий"}
                      </button>
                    </form>

                    {isCommentsLoading ? (
                      <p>Загружаем комментарии...</p>
                    ) : commentsError ? (
                      <p>{commentsError}</p>
                    ) : comments.length === 0 ? (
                      <p>Комментариев пока нет.</p>
                    ) : (
                      <ul>
                        {comments.map((comment) => (
                          <li key={comment.id}>
                            <p>{comment.text}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </section>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export default App;