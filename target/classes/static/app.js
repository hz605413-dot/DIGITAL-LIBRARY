
/* =========================================================
   LIBRARYOS — DIGITAL LIBRARY MANAGEMENT SYSTEM
   Frontend Controller
   Spring Boot REST API Integration
   ========================================================= */

/* ===================== GLOBAL STATE ===================== */

const $ = id => document.getElementById(id);

let books = [];
let members = [];
let loans = [];
let payments = [];

const READER_KEY = "library-demo-reader";

const readerHeaders = {
    "X-Reader-Key": READER_KEY
};

const pageTitles = {
    dashboard: "Overview",
    books: "Book Catalogue",
    members: "Library Members",
    loans: "Issue / Return",
    payments: "Payments & Fines",
    reader: "Digital Library",
    bookmarks: "My Bookmarks"
};

/* ===================== HTML SAFETY ===================== */

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function money(value) {
    return "PKR " + Number(value || 0).toLocaleString("en-PK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(value) {
    if (!value) return "—";
    return String(value).replace("T", " ").slice(0, 16);
}

function formatError(message) {
    try {
        const data = JSON.parse(message);
        return data.message || data.error || message;
    } catch {
        return message;
    }
}

/* ===================== API HANDLER ===================== */

async function api(path, options = {}) {
    const response = await fetch("/api" + path, options);

    if (!response.ok) {
        const message = await response.text();
        throw new Error(formatError(message || "Request failed."));
    }

    if (response.status === 204) return null;

    const text = await response.text();

    return text ? JSON.parse(text) : null;
}

/* ===================== NOTIFICATIONS ===================== */

let toastTimer;

function note(message, type = "success") {
    const toast = $("toast");

    if (!toast) return;

    clearTimeout(toastTimer);

    toast.textContent = message;

    toast.className = "show";
    toast.dataset.type = type;

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}

/* ===================== NAVIGATION ===================== */

function show(view) {
    if (!pageTitles[view]) return;

    document.querySelectorAll(".view").forEach(section => {
        section.hidden = section.id !== view;
    });

    $("title").textContent = pageTitles[view];

    document.querySelectorAll("aside nav button").forEach(button => {
        const active = button.dataset.view === view;

        button.classList.toggle("active", active);

        if (active) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    const actions = {
        dashboard: dashboard,
        books: loadBooks,
        members: loadMembers,
        loans: loadLoans,
        payments: loadPayments,
        reader: loadReader,
        bookmarks: loadBookmarks
    };

    actions[view]();
}

document.querySelectorAll("aside nav button").forEach(button => {
    button.addEventListener("click", () => {
        show(button.dataset.view);
    });
});

/* ===================== DASHBOARD ===================== */

async function dashboard() {
    try {
        const data = await api("/dashboard");

        $("sBooks").textContent = data.books ?? 0;
        $("sMembers").textContent = data.members ?? 0;
        $("sLoans").textContent = data.activeLoans ?? 0;
        $("sOverdue").textContent = data.overdue ?? 0;
        $("sPayments").textContent = money(data.payments);

    } catch (error) {
        note(error.message, "error");
    }
}

/* =========================================================
   BOOK MANAGEMENT
   ========================================================= */

async function loadBooks() {
    try {
        books = await api("/books");
        renderBooks();

    } catch (error) {
        note(error.message, "error");
    }
}

function renderBooks() {
    const container = $("bookList");
    const search = ($("search").value || "").toLowerCase();

    const filtered = books.filter(book => {
        const text = [
            book.title,
            book.author,
            book.isbn,
            book.category
        ].join(" ").toLowerCase();

        return text.includes(search);
    });

    container.innerHTML = filtered.map(book => `
        <article class="book">

            ${book.coverImage
                ? `<img src="${esc(book.coverImage)}"
                        alt="${esc(book.title)} cover"
                        onerror="this.style.display='none'">`
                : `<div class="book-cover-placeholder">
                       <span>📚</span>
                       <small>No cover image</small>
                   </div>`
            }

            <h3>${esc(book.title)}</h3>

            <p>${esc(book.author || "Unknown author")}</p>

            <p>
                ${esc(book.category || "Uncategorized")}
            </p>

            <p>
                <strong>${book.availableCopies ?? 0}</strong>
                available /
                ${book.totalCopies ?? 0} total
            </p>

            <div class="book-actions">
                <button onclick="editBook(${book.id})">
                    Edit
                </button>

                <button class="danger"
                        onclick="deleteBook(${book.id})">
                    Delete
                </button>
            </div>

        </article>
    `).join("") || "<p>No books found.</p>";
}

function resetBook() {
    $("bookForm").reset();
    $("bookId").value = "";
    $("bCopies").value = 1;
}

window.editBook = function(id) {
    const book = books.find(item => item.id === id);

    if (!book) return;

    $("bookId").value = book.id;
    $("bTitle").value = book.title || "";
    $("bAuthor").value = book.author || "";
    $("bIsbn").value = book.isbn || "";
    $("bCategory").value = book.category || "";
    $("bCopies").value = book.totalCopies ?? 1;

    $("bookForm").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
};

window.deleteBook = async function(id) {
    if (!confirm("Are you sure you want to delete this book?")) {
        return;
    }

    try {
        await api("/books/" + id, {
            method: "DELETE"
        });

        note("Book deleted successfully.");

        await loadBooks();
        await dashboard();

    } catch (error) {
        note(error.message, "error");
    }
};

$("bookForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("bookId").value;

    const book = {
        title: $("bTitle").value.trim(),
        author: $("bAuthor").value.trim(),
        isbn: $("bIsbn").value.trim() || null,
        category: $("bCategory").value.trim(),
        totalCopies: Number($("bCopies").value)
    };

    if (!book.title) {
        note("Please enter a book title.", "error");
        return;
    }

    if (!Number.isInteger(book.totalCopies) || book.totalCopies < 0) {
        note("Enter a valid number of copies.", "error");
        return;
    }

    const formData = new FormData();

    formData.append(
        "book",
        new Blob([JSON.stringify(book)], {
            type: "application/json"
        })
    );

    const image = $("bImage").files[0];

    if (image) {
        formData.append("image", image);
    }

    try {
        await api("/books" + (id ? "/" + id : ""), {
            method: id ? "PUT" : "POST",
            body: formData
        });

        resetBook();

        note(id ? "Book updated successfully." : "Book added successfully.");

        await loadBooks();
        await dashboard();

    } catch (error) {
        note(error.message, "error");
    }
});

/* =========================================================
   MEMBER MANAGEMENT
   ========================================================= */

async function loadMembers() {
    try {
        members = await api("/members");

        $("memberList").innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Full Name</th>
                        <th>Member Code</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>
                    ${members.map(member => `
                        <tr>
                            <td>${esc(member.fullName)}</td>
                            <td>${esc(member.memberCode)}</td>
                            <td>${esc(member.email)}</td>
                            <td>${esc(member.phone)}</td>

                            <td>
                                <button class="light"
                                    onclick="editMember(${member.id})">
                                    Edit
                                </button>

                                <button class="danger"
                                    onclick="deleteMember(${member.id})">
                                    Delete
                                </button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>

            ${members.length === 0
                ? "<p>No members registered yet.</p>"
                : ""}
        `;

    } catch (error) {
        note(error.message, "error");
    }
}

function resetMember() {
    $("memberForm").reset();
    $("memberId").value = "";
}

window.editMember = function(id) {
    const member = members.find(item => item.id === id);

    if (!member) return;

    $("memberId").value = member.id;
    $("mName").value = member.fullName || "";
    $("mEmail").value = member.email || "";
    $("mPhone").value = member.phone || "";
    $("mAddress").value = member.address || "";

    $("memberForm").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
};

window.deleteMember = async function(id) {
    if (!confirm("Are you sure you want to delete this member?")) {
        return;
    }

    try {
        await api("/members/" + id, {
            method: "DELETE"
        });

        note("Member deleted successfully.");

        await loadMembers();
        await dashboard();

    } catch (error) {
        note(error.message, "error");
    }
};

$("memberForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("memberId").value;

    const member = {
        fullName: $("mName").value.trim(),
        email: $("mEmail").value.trim() || null,
        phone: $("mPhone").value.trim(),
        address: $("mAddress").value.trim()
    };

    if (!member.fullName) {
        note("Please enter the member name.", "error");
        return;
    }

    try {
        await api("/members" + (id ? "/" + id : ""), {
            method: id ? "PUT" : "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(member)
        });

        resetMember();

        note(id ? "Member updated successfully." : "Member registered successfully.");

        await loadMembers();
        await dashboard();

    } catch (error) {
        note(error.message, "error");
    }
});

/* =========================================================
   ISSUE AND RETURN BOOKS
   ========================================================= */

async function loadLoans() {
    try {
        [loans, books, members] = await Promise.all([
            api("/loans"),
            api("/books"),
            api("/members")
        ]);

        $("loanBook").innerHTML = books
            .filter(book => book.availableCopies > 0)
            .map(book => `
                <option value="${book.id}">
                    ${esc(book.title)}
                    (${book.availableCopies} available)
                </option>
            `).join("");

        $("loanMember").innerHTML = members.map(member => `
            <option value="${member.id}">
                ${esc(member.fullName)}
            </option>
        `).join("");

        if (!$("dueDate").value) {
            const date = new Date();
            date.setDate(date.getDate() + 14);

            const localDate = new Date(
                date.getTime() - date.getTimezoneOffset() * 60000
            ).toISOString().slice(0, 10);

            $("dueDate").value = localDate;
        }

        const rows = loans.slice().reverse().map(loan => `
            <tr>
                <td>${esc(loan.book?.title)}</td>
                <td>${esc(loan.member?.fullName)}</td>
                <td>${esc(loan.issueDate)}</td>
                <td>${esc(loan.dueDate)}</td>

                <td>
                    <span class="badge ${loan.status === "RETURNED" ? "" : "warn"}">
                        ${esc(loan.status)}
                    </span>
                </td>

                <td>
                    ${loan.status === "ISSUED"
                        ? `<button onclick="returnLoan(${loan.id})">
                               Return
                           </button>`
                        : "Completed"
                    }
                </td>
            </tr>
        `).join("");

        $("loanList").innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Book</th>
                        <th>Member</th>
                        <th>Issue Date</th>
                        <th>Due Date</th>
                        <th>Status</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>${rows}</tbody>
            </table>

            ${loans.length === 0
                ? "<p>No issue records available.</p>"
                : ""}
        `;

    } catch (error) {
        note(error.message, "error");
    }
}

$("loanForm").addEventListener("submit", async event => {
    event.preventDefault();

    if (!$("loanBook").value || !$("loanMember").value) {
        note("Please select both a book and a member.", "error");
        return;
    }

    try {
        await api("/loans", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                bookId: $("loanBook").value,
                memberId: $("loanMember").value,
                dueDate: $("dueDate").value
            })
        });

        note("Book issued successfully.");

        await loadLoans();
        await dashboard();

    } catch (error) {
        note(error.message, "error");
    }
});

window.returnLoan = async function(id) {
    if (!confirm("Confirm that this book has been returned?")) {
        return;
    }

    try {
        const result = await api(`/loans/${id}/return`, {
            method: "POST"
        });

        note("Book returned. Fine: " + money(result.fineAmount));

        await loadLoans();
        await dashboard();

    } catch (error) {
        note(error.message, "error");
    }
};

/* =========================================================
   PAYMENTS AND FINES
   ========================================================= */

async function loadPayments() {
    try {
        [loans, payments] = await Promise.all([
            api("/loans"),
            api("/payments")
        ]);

        const outstandingLoans = loans.filter(loan => {
            return Number(loan.fineAmount || 0) >
                   Number(loan.paidAmount || 0);
        });

        $("outstanding").innerHTML = outstandingLoans.length
            ? outstandingLoans.map(loan => {
                const remaining =
                    Number(loan.fineAmount) - Number(loan.paidAmount);

                return `
                    <div class="fine-card">
                        <p>
                            <strong>${esc(loan.book?.title)}</strong>
                        </p>

                        <p>
                            Member: ${esc(loan.member?.fullName)}
                        </p>

                        <p>
                            Outstanding:
                            <strong>${money(remaining)}</strong>
                        </p>

                        <button onclick="payFine(${loan.id}, ${remaining})">
                            Record Payment
                        </button>
                    </div>
                `;
            }).join("")
            : "<p>No outstanding fines.</p>";

        $("paymentList").innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Payment Date</th>
                        <th>Member</th>
                        <th>Amount</th>
                        <th>Method</th>
                        <th>Reference</th>
                    </tr>
                </thead>

                <tbody>
                    ${payments.map(payment => `
                        <tr>
                            <td>${formatDate(payment.paidAt)}</td>
                            <td>${esc(payment.loan?.member?.fullName)}</td>
                            <td>${money(payment.amount)}</td>
                            <td>${esc(payment.method)}</td>
                            <td>${esc(payment.referenceNote)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>

            ${payments.length === 0
                ? "<p>No payments recorded yet.</p>"
                : ""}
        `;

    } catch (error) {
        note(error.message, "error");
    }
}

window.payFine = async function(id, maximum) {
    const amount = prompt(
        "Enter payment amount. Maximum: " + money(maximum),
        maximum.toFixed(2)
    );

    if (amount === null) return;

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0 || value > maximum + 0.001) {
        note("Please enter a valid payment amount.", "error");
        return;
    }

    const method = prompt(
        "Payment method: Cash / Bank / Easypaisa / JazzCash",
        "Cash"
    );

    if (method === null || !method.trim()) return;

    const referenceNote = prompt(
        "Enter receipt or reference note:",
        ""
    );

    if (referenceNote === null) return;

    try {
        await api(`/loans/${id}/payments`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                amount: value,
                method: method.trim(),
                referenceNote: referenceNote.trim()
            })
        });

        note("Payment recorded successfully.");

        await loadPayments();
        await dashboard();

    } catch (error) {
        note(error.message, "error");
    }
};

/* =========================================================
   DIGITAL LIBRARY
   ========================================================= */

async function loadReader() {
    try {
        books = await api("/reader/books");
        renderReader();

    } catch (error) {
        note(error.message, "error");
    }
}

function renderReader() {
    const query = ($("readerSearch").value || "").toLowerCase();

    const filtered = books.filter(book => {
        const text = [
            book.title,
            book.author,
            book.category
        ].join(" ").toLowerCase();

        return text.includes(query);
    });

    $("readerList").innerHTML = filtered.map(book => `
        <article class="book">

            ${book.coverImage
                ? `<img src="${esc(book.coverImage)}"
                        alt="${esc(book.title)} cover"
                        onerror="this.style.display='none'">`
                : `<div class="book-cover-placeholder">
                       <span>📖</span>
                   </div>`
            }

            <h3>${esc(book.title)}</h3>

            <p>${esc(book.author)}</p>

            <p>${esc(book.category)}</p>

            <button onclick="readBook(${book.id})">
                Read Sample
            </button>

            <button class="light"
                    onclick="bookmarkBook(${book.id})">
                Save Bookmark
            </button>

        </article>
    `).join("") || "<p>No digital books found.</p>";
}

/* ===================== DIGITAL READER ===================== */

window.readBook = async function(id) {
    try {
        const book = await api("/reader/books/" + id);

        const pane = $("readerPane");

        pane.hidden = false;

        pane.innerHTML = `
            <h2>${esc(book.title)}</h2>

            <p>
                ${esc(book.author)} ·
                ${esc(book.category)}
            </p>

            <div class="reading-content">
                <h3>Reading Preview</h3>

                <p style="white-space:pre-wrap;line-height:1.9">
                    ${esc(book.content || book.description ||
                        "No reading preview has been added yet.")}
                </p>
            </div>

            <div class="reader-bookmark-form">

                <label>
                    Page / Reading Position

                    <input
                        id="markPage"
                        type="number"
                        min="1"
                        value="1"
                    >
                </label>

                <label>
                    Personal Note

                    <input
                        id="markNote"
                        type="text"
                        placeholder="Write a note about this page..."
                    >
                </label>

                <div class="actions">
                    <button id="saveReaderBookmark">
                        Save Bookmark
                    </button>

                    <button type="button"
                            class="light"
                            id="closeReader">
                        Close Reader
                    </button>
                </div>

            </div>
        `;

        $("closeReader").addEventListener("click", () => {
            pane.hidden = true;
        });

        $("saveReaderBookmark").addEventListener("click", () => {
            saveCurrentBookmark(book.id);
        });

        pane.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        note(error.message, "error");
    }
};

/* ===================== SAVE BOOKMARK ===================== */

window.bookmarkBook = async function(id) {
    const page = prompt(
        "Enter the page or reading position:",
        "1"
    );

    if (page === null) return;

    const pageNumber = Number(page);

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
        note("Enter a valid page number.", "error");
        return;
    }

    try {
        await api("/reader/bookmarks", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...readerHeaders
            },
            body: JSON.stringify({
                bookId: id,
                pageNumber: pageNumber,
                note: ""
            })
        });

        note("Bookmark saved successfully.");

    } catch (error) {
        note(error.message, "error");
    }
};

window.saveCurrentBookmark = async function(id) {
    const pageNumber = Number($("markPage").value || 1);

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
        note("Enter a valid page number.", "error");
        return;
    }

    try {
        await api("/reader/bookmarks", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...readerHeaders
            },
            body: JSON.stringify({
                bookId: id,
                pageNumber: pageNumber,
                note: $("markNote").value.trim()
            })
        });

        note("Reading bookmark saved successfully.");

    } catch (error) {
        note(error.message, "error");
    }
};

/* =========================================================
   BOOKMARK MANAGEMENT
   ========================================================= */

async function loadBookmarks() {
    try {
        const bookmarks = await api("/reader/bookmarks", {
            headers: readerHeaders
        });

        $("bookmarkList").innerHTML = bookmarks.length
            ? `
                <table>
                    <thead>
                        <tr>
                            <th>Book</th>
                            <th>Page</th>
                            <th>Personal Note</th>
                            <th>Saved Date</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${bookmarks.map(mark => `
                            <tr>
                                <td>${esc(mark.book?.title)}</td>

                                <td>${mark.pageNumber}</td>

                                <td>${esc(mark.note)}</td>

                                <td>${formatDate(mark.savedAt)}</td>

                                <td>
                                    <button onclick="readBook(${mark.book.id})">
                                        Continue
                                    </button>

                                    <button class="danger"
                                        onclick="removeBookmark(${mark.book.id})">
                                        Remove
                                    </button>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            `
            : "<p>No bookmarks saved yet.</p>";

    } catch (error) {
        note(error.message, "error");
    }
}

window.removeBookmark = async function(id) {
    if (!confirm("Remove this bookmark?")) return;

    try {
        await api("/reader/bookmarks/" + id, {
            method: "DELETE",
            headers: readerHeaders
        });

        note("Bookmark removed.");

        await loadBookmarks();

    } catch (error) {
        note(error.message, "error");
    }
};

/* =========================================================
   INITIAL APPLICATION STARTUP
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    show("dashboard");
});
