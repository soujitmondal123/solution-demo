
(() => {
    "use strict";

    // ==========================================
    // 1. CONFIGURATION & CONSTANTS
    // ==========================================

    const KEY = "solution_demo_v1";
    const DEFAULT_CUSTOMER = "XYZ_CUSTOMER";

    const STATUSES = [
        "Payment Failed",
        "Refund Initiated",
        "Processing",
        "Bank Confirmed",
        "Refund Completed"
    ];

    const TICKET_STATUSES = [
        "Open",
        "In Progress",
        "Resolved"
    ];


    // ==========================================
    // 2. HELPER FUNCTIONS
    // ==========================================

    const $ = (selector, root = document) =>
        root.querySelector(selector);

    const $$ = (selector, root = document) =>
        [...root.querySelectorAll(selector)];

    const nowISO = () =>
        new Date().toISOString();

    const fmtDate = value =>
        new Date(value).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });

    const money = amount =>
        "₹" + Number(amount).toLocaleString("en-IN", {
            maximumFractionDigits: 2
        });

    const uid = prefix =>
        prefix + "-" +
        Date.now().toString(36).toUpperCase() + "-" +
        Math.random().toString(36).slice(2, 6).toUpperCase();

    const esc = value =>
        String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);


    // ==========================================
    // 3. INITIAL DEMO DATA
    // ==========================================

    const seed = () => {

        const daysAgo = days =>
            new Date(Date.now() - days * 86400000).toISOString();

        const daysFromNow = days =>
            new Date(Date.now() + days * 86400000).toISOString();

        return {

            customer: DEFAULT_CUSTOMER,

            transactions: [

                {
                    id: "PC240891",
                    merchant: "Blue Tokai Coffee",
                    amount: 240,
                    date: daysAgo(0),
                    status: "Processing",
                    eta: daysFromNow(3),
                    note: "Bank confirmation is in progress."
                },

                {
                    id: "PC240876",
                    merchant: "Metro Smart Card",
                    amount: 100,
                    date: daysAgo(1),
                    status: "Refund Initiated",
                    eta: daysFromNow(2),
                    note: "Your refund request has been sent to the bank."
                },

                {
                    id: "PC240852",
                    merchant: "The Daily Store",
                    amount: 685,
                    date: daysAgo(2),
                    status: "Refund Completed",
                    eta: daysAgo(0),
                    note: "The refund has reached your original payment account."
                },

                {
                    id: "PC240821",
                    merchant: "City Canteen",
                    amount: 85,
                    date: daysAgo(4),
                    status: "Payment Failed",
                    eta: daysFromNow(1),
                    note: "The payment did not complete. Refund processing will follow."
                },

                {
                    id: "PC240790",
                    merchant: "Book Nook",
                    amount: 499,
                    date: daysAgo(6),
                    status: "Refund Completed",
                    eta: daysAgo(0),
                    note: "Refund completed successfully."
                }

            ],

            notifications: [

                {
                    id: uid("MSG"),
                    title: `We're on it, ${DEFAULT_CUSTOMER}.`,
                    body: `Your payment of ₹240 to Blue Tokai Coffee is taking a little longer than expected. We're checking with the bank and will keep you updated. Reference: PC240891.`,
                    date: daysAgo(0),
                    read: false,
                    transactionId: "PC240891"
                },

                {
                    id: uid("MSG"),
                    title: "Your refund has been initiated",
                    body: "Good news — the ₹100 refund for Metro Smart Card is now in the bank's queue. We'll let you know when it moves.",
                    date: daysAgo(1),
                    read: true,
                    transactionId: "PC240876"
                },

                {
                    id: uid("MSG"),
                    title: "Refund completed",
                    body: "Your ₹685 refund from The Daily Store has been completed. Thank you for your patience.",
                    date: daysAgo(2),
                    read: true,
                    transactionId: "PC240852"
                }

            ],

            tickets: [

                {
                    id: "TKT-24031",
                    transactionId: "PC240821",
                    category: "Payment Failed",
                    description: "The payment failed but I am not sure about the refund timeline.",
                    status: "In Progress",
                    created: daysAgo(3),

                    replies: [
                        {
                            text: "We're checking the transaction with the payment partner. We'll update this ticket shortly.",
                            from: "Solution Support",
                            date: daysAgo(2)
                        }
                    ],

                    activity: [
                        {
                            text: "Ticket created",
                            date: daysAgo(3)
                        },
                        {
                            text: "Status changed to In Progress",
                            date: daysAgo(2)
                        }
                    ]
                }

            ],

            admin: false

        };
    };


    // ==========================================
    // 4. LOAD & SAVE DATA
    // ==========================================

    let data;

    try {
        data = JSON.parse(localStorage.getItem(KEY));
    } catch (error) {
        data = null;
    }

    if (
        !data ||
        !Array.isArray(data.transactions) ||
        !Array.isArray(data.notifications) ||
        !Array.isArray(data.tickets)
    ) {
        data = seed();
    }

    // Force the requested customer name.
    data.customer = DEFAULT_CUSTOMER;

    // Migrate old notification text.
    data.notifications.forEach(notification => {

        notification.title = String(notification.title || "")
            .replace(/Soujit Mondal|Soujit|XYZ-Customer/g, DEFAULT_CUSTOMER);

        notification.body = String(notification.body || "")
            .replace(/Soujit Mondal|Soujit|XYZ-Customer/g, DEFAULT_CUSTOMER);

    });

    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify(data));
        } catch (error) {
            toast("Unable to save demo data in this browser.");
        }
    }


    // ==========================================
    // 5. APPLICATION STATE
    // ==========================================

    let currentPage = "home";
    let adminTab = "transactions";
    let selectedRefund = null;
    let toastTimer = null;


    // ==========================================
    // 6. BASIC APPLICATION UTILITIES
    // ==========================================

    function toast(message) {

        const element = $("#toast");

        element.textContent = message;
        element.classList.add("show");

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            element.classList.remove("show");
        }, 2600);
    }


    function transaction(id) {

        return data.transactions.find(item =>
            item.id === id
        );
    }


    function unreadCount() {

        return data.notifications.filter(item =>
            !item.read
        ).length;
    }


    function statusClass(status) {

        if (status === "Refund Completed") {
            return "status-complete";
        }

        if (
            status === "Processing" ||
            status === "Bank Confirmed"
        ) {
            return "status-processing";
        }

        return "";
    }


    // ==========================================
    // 7. NOTIFICATION SYSTEM
    // ==========================================

    function addNotification(title, body, transactionId) {

        const duplicate = data.notifications.find(item =>
            item.transactionId === transactionId &&
            item.title === title &&
            Date.now() - new Date(item.date).getTime() < 60000
        );

        if (duplicate) return;

        data.notifications.unshift({

            id: uid("MSG"),
            title,
            body,
            date: nowISO(),
            read: false,
            transactionId

        });

        save();
    }


    function generateStatusMessage(t) {

        const messages = {

            "Payment Failed":
                `We're sorry, ${data.customer}. Your payment of ${money(t.amount)} to ${t.merchant} could not be completed. We understand this is frustrating. We'll share the next update here. Reference: ${t.id}.`,

            "Refund Initiated":
                `A quick update, ${data.customer}: the ${money(t.amount)} refund for ${t.merchant} has been initiated. Your bank is now processing it. Reference: ${t.id}.`,

            "Processing":
                `We're keeping an eye on it, ${data.customer}. Your ${money(t.amount)} refund from ${t.merchant} is processing with the bank. We'll let you know as soon as it moves. Reference: ${t.id}.`,

            "Bank Confirmed":
                `Good progress, ${data.customer}. The bank has confirmed the ${money(t.amount)} refund for ${t.merchant}. It should reflect in your account soon. Reference: ${t.id}.`,

            "Refund Completed":
                `It's sorted, ${data.customer}! Your ${money(t.amount)} refund from ${t.merchant} is marked complete. Thank you for giving us time to put this right. Reference: ${t.id}.`

        };


        const title = {

            "Payment Failed": "We're sorry about your payment",

            "Refund Completed": "Your refund is complete"

        }[t.status] || `Your refund update: ${t.status}`;


        addNotification(
            title,
            messages[t.status],
            t.id
        );
    }


    // ==========================================
    // 8. DASHBOARD COUNTS
    // ==========================================

    function renderCounts() {

        $("#pendingCount").textContent =
            data.transactions.filter(item =>
                item.status !== "Refund Completed"
            ).length;

        $("#resolvedCount").textContent =
            data.transactions.filter(item =>
                item.status === "Refund Completed"
            ).length;


        $("#unreadDot").classList.toggle(
            "hidden",
            !unreadCount()
        );

        $("#navUnread").classList.toggle(
            "hidden",
            !unreadCount()
        );


        $("#notificationCount").textContent =
            `${data.notifications.length} updates · ${unreadCount()} unread`;


        $("#greetingName").textContent = data.customer;

        // Do not append another surname.
        $("#profileName").textContent = DEFAULT_CUSTOMER;

        $("#nameInput").value = DEFAULT_CUSTOMER;
    }


    // ==========================================
    // 9. TRANSACTION COMPONENT
    // ==========================================

    function transactionRow(t) {

        return `
            <button
                class="transaction-row"
                data-transaction="${esc(t.id)}"
            >

                <span class="merchant-icon">
                    ${esc(t.merchant.slice(0, 1).toUpperCase())}
                </span>

                <span class="transaction-main">

                    <b>${esc(t.merchant)}</b>

                    <small>
                        ${esc(t.id)} · ${fmtDate(t.date)}
                    </small>

                </span>

                <span class="transaction-end">

                    <b>${money(t.amount)}</b>

                    <small class="status-text ${statusClass(t.status)}">
                        ${esc(t.status)}
                    </small>

                </span>

            </button>
        `;
    }


    // ==========================================
    // 10. HOME PAGE
    // ==========================================

    function renderHome() {

        const recent = [...data.transactions]
            .sort((a, b) =>
                new Date(b.date) - new Date(a.date)
            )
            .slice(0, 3);

        $("#recentTransactions").innerHTML =
            recent.map(transactionRow).join("");
    }


    // ==========================================
    // 11. REFUND TRACKING
    // ==========================================

    function renderRefunds(query = "") {

        const search = query.trim().toLowerCase();

        const matches = data.transactions.filter(item =>
            item.id.toLowerCase().includes(search) ||
            item.merchant.toLowerCase().includes(search)
        );


        $("#refundResults").innerHTML = matches.length

            ? matches.map(transactionRow).join("")

            : `
                <div class="empty-state">
                    No transactions found.
                    Try another ID or merchant.
                </div>
            `;


        if (
            selectedRefund &&
            !transaction(selectedRefund)
        ) {
            selectedRefund = null;
            $("#refundDetail").classList.add("hidden");
        }
    }


    function renderRefundDetail(id) {

        const t = transaction(id);

        if (!t) return;

        selectedRefund = id;

        const index = STATUSES.indexOf(t.status);


        const timeline = STATUSES.map((status, i) => `

            <div class="timeline-item ${
                i < index ? "done" :
                i === index ? "current" : ""
            }">

                <b>${status}</b>

                <small>
                    ${
                        i < index
                            ? "Completed"
                            : i === index
                                ? "Current status"
                                : "Waiting for previous step"
                    }
                </small>

            </div>

        `).join("");


        $("#refundDetail").innerHTML = `

            <div class="detail-head">

                <div>
                    <h3>${esc(t.merchant)}</h3>
                    <small class="muted">${esc(t.id)}</small>
                </div>

                <div class="detail-amount">
                    ${money(t.amount)}
                </div>

            </div>


            <div class="detail-meta">

                <div>
                    <span>PAYMENT DATE</span>
                    <b>${fmtDate(t.date)}</b>
                </div>

                <div>
                    <span>ESTIMATED REFUND</span>

                    <b>
                        ${
                            t.status === "Refund Completed"
                                ? "Completed"
                                : fmtDate(t.eta)
                        }
                    </b>
                </div>

            </div>


            <div class="timeline">
                ${timeline}
            </div>


            <p class="muted">
                ${esc(t.note || "We'll keep you informed as the status changes.")}
            </p>

        `;

        $("#refundDetail").classList.remove("hidden");
    }


    // ==========================================
    // 12. NOTIFICATION PAGE
    // ==========================================

    function renderNotifications() {

        $("#notificationList").innerHTML =

            data.notifications.length

                ? data.notifications.map(item => `

                    <article class="notification-card ${
                        item.read ? "" : "unread"
                    }">

                        <span class="unread-label">
                            ${item.read ? "READ" : "NEW"}
                        </span>

                        <h4>${esc(item.title)}</h4>

                        <p>${esc(item.body)}</p>

                        <small>
                            ${fmtDate(item.date)}
                            · ${esc(item.transactionId || "SOLUTION")}
                        </small>


                        <div class="notification-actions">

                            <button data-copy="${esc(item.id)}">
                                Copy message
                            </button>

                            <button data-share="${esc(item.id)}">
                                Share
                            </button>

                            <button data-read="${esc(item.id)}">
                                ${item.read ? "Mark unread" : "Mark read"}
                            </button>

                        </div>

                    </article>

                `).join("")

                : `
                    <div class="empty-state">
                        No messages yet.
                        Updates will appear here.
                    </div>
                `;
    }


    // ==========================================
    // 13. SUPPORT TICKETS
    // ==========================================

    function renderTicketOptions() {

        $("#ticketTransaction").innerHTML = `

            <option value="">
                Choose a transaction
            </option>

            ${data.transactions.map(t => `

                <option value="${esc(t.id)}">

                    ${esc(t.id)}
                    · ${esc(t.merchant)}
                    (${money(t.amount)})

                </option>

            `).join("")}

        `;
    }


    function renderTickets() {

        const sortedTickets = [...data.tickets].sort(
            (a, b) =>
                new Date(b.created) - new Date(a.created)
        );


        $("#ticketList").innerHTML = sortedTickets.length

            ? sortedTickets.map(t => `

                <article class="ticket-card">

                    <div class="ticket-card-head">

                        <div>
                            <h4>${esc(t.category)}</h4>

                            <p>
                                ${esc(t.id)}
                                · ${esc(t.transactionId)}
                            </p>
                        </div>

                        <span class="status-text ${
                            t.status === "Resolved"
                                ? "status-complete"
                                : t.status === "In Progress"
                                    ? "status-processing"
                                    : ""
                        }">
                            ${esc(t.status)}
                        </span>

                    </div>

                    <p style="margin-top:7px">
                        ${esc(t.description)}
                    </p>

                    <button
                        class="text-action"
                        data-ticket-detail="${esc(t.id)}"
                    >
                        View details →
                    </button>

                </article>

            `).join("")

            : `
                <div class="empty-state">
                    No tickets yet.
                    Create one above and our team will take it from here.
                </div>
            `;
    }


    // ==========================================
    // 14. ADMIN PANEL
    // ==========================================

    function renderAdmin() {

        $("#adminState").innerHTML = data.admin

            ? 'On <span>⌃</span>'

            : 'Off <span>⌄</span>';


        $("#adminPanel").classList.toggle(
            "hidden",
            !data.admin
        );

        if (!data.admin) return;


        $$(".admin-tabs button").forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.adminTab === adminTab
            );

        });


        if (adminTab === "transactions") {

            $("#adminContent").innerHTML =
                data.transactions.map(t => `

                    <div class="admin-item">

                        <b>
                            ${esc(t.merchant)}
                            · ${money(t.amount)}
                        </b>

                        <small>
                            ${esc(t.id)}
                            · ${esc(t.status)}
                        </small>

                        <div class="admin-controls">

                            <select data-status-for="${esc(t.id)}">

                                ${STATUSES.map(status => `

                                    <option
                                        ${status === t.status ? "selected" : ""}
                                    >
                                        ${status}
                                    </option>

                                `).join("")}

                            </select>

                            <button data-update-transaction="${esc(t.id)}">
                                Update
                            </button>

                        </div>

                    </div>

                `).join("");

        }

        else {

            $("#adminContent").innerHTML = data.tickets.length

                ? data.tickets.map(t => `

                    <div class="admin-item">

                        <b>
                            ${esc(t.id)}
                            · ${esc(t.category)}
                        </b>

                        <small>
                            ${esc(t.description)}
                        </small>

                        <div class="admin-controls">

                            <select data-ticket-status="${esc(t.id)}">

                                ${TICKET_STATUSES.map(status => `

                                    <option
                                        ${status === t.status ? "selected" : ""}
                                    >
                                        ${status}
                                    </option>

                                `).join("")}

                            </select>

                            <button data-update-ticket="${esc(t.id)}">
                                Update
                            </button>

                        </div>


                        <div class="admin-reply">

                            <input
                                id="reply-${esc(t.id)}"
                                placeholder="Write a reply..."
                                maxlength="240"
                            >

                            <button data-reply="${esc(t.id)}">
                                Send
                            </button>

                        </div>

                    </div>

                `).join("")

                : `
                    <p class="muted">
                        No tickets to manage yet.
                    </p>
                `;
        }
    }


    // ==========================================
    // 15. RENDER ALL COMPONENTS
    // ==========================================

    function renderAll() {

        renderCounts();

        renderHome();

        renderRefunds(
            $("#transactionSearch").value
        );

        renderNotifications();

        renderTicketOptions();

        renderTickets();

        renderAdmin();
    }


    // ==========================================
    // 16. PAGE NAVIGATION
    // ==========================================

    function navigate(page) {

        if (!$("#page-" + page)) return;

        currentPage = page;


        $$(".app-page").forEach(section => {

            section.classList.toggle(
                "active",
                section.id === "page-" + page
            );

        });


        $$(".nav-item").forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.go === page
            );

        });


        $("#appViewport").scrollTop = 0;


        if (page === "notifications") {
            renderNotifications();
        }

        if (page === "profile") {
            renderAdmin();
        }
    }


    // ==========================================
    // 17. COPY & SHARE FUNCTIONS
    // ==========================================

    async function copyText(text) {

        try {

            await navigator.clipboard.writeText(text);

            toast("Message copied.");

        } catch (error) {

            const area = document.createElement("textarea");

            area.value = text;

            document.body.appendChild(area);

            area.select();

            document.execCommand("copy");

            area.remove();

            toast("Message copied.");
        }
    }


    async function shareText(text) {

        if (navigator.share) {

            try {

                await navigator.share({
                    title: "Solution update",
                    text
                });

            } catch (error) {
                // User cancelled sharing.
            }

        } else {

            copyText(text);
        }
    }


    // ==========================================
    // 18. TICKET DETAIL MODAL
    // ==========================================

    function showTicket(id) {

        const ticket = data.tickets.find(
            item => item.id === id
        );

        if (!ticket) return;


        const backdrop = $("#modalBackdrop");
        const modal = $("#modal");


        modal.innerHTML = `

            <button class="modal-close" id="closeModal">
                ✕
            </button>

            <p class="eyebrow-mini">
                SUPPORT REQUEST · ${esc(ticket.id)}
            </p>

            <h3>${esc(ticket.category)}</h3>

            <p>${esc(ticket.description)}</p>


            <p>
                <b>Transaction:</b> ${esc(ticket.transactionId)}
                <br>

                <b>Status:</b> ${esc(ticket.status)}
                <br>

                <b>Created:</b> ${fmtDate(ticket.created)}
            </p>


            <h3 style="font-size:12px;margin-top:17px">
                Activity
            </h3>

            ${ticket.activity.map(activity => `

                <div class="modal-activity">

                    <b>${esc(activity.text)}</b>

                    <small>${fmtDate(activity.date)}</small>

                </div>

            `).join("")}


            <h3 style="font-size:12px;margin-top:14px">
                Replies
            </h3>

            ${
                ticket.replies.length

                    ? ticket.replies.map(reply => `

                        <div class="modal-reply">

                            ${esc(reply.text)}

                            <small>
                                ${esc(reply.from)}
                                · ${fmtDate(reply.date)}
                            </small>

                        </div>

                    `).join("")

                    : `
                        <p>
                            No replies yet.
                            Our team will respond here.
                        </p>
                    `
            }

        `;


        backdrop.classList.remove("hidden");


        $("#closeModal").addEventListener("click", () => {

            backdrop.classList.add("hidden");

        });
    }


    // ==========================================
    // 19. GLOBAL CLICK EVENTS
    // ==========================================

    document.addEventListener("click", async event => {

        const nav = event.target.closest("[data-go]");

        if (nav) {
            navigate(nav.dataset.go);
            return;
        }


        const transactionButton =
            event.target.closest("[data-transaction]");

        if (transactionButton) {

            navigate("refunds");

            renderRefundDetail(
                transactionButton.dataset.transaction
            );

            return;
        }


        const readButton =
            event.target.closest("[data-read]");

        if (readButton) {

            const notification = data.notifications.find(
                item => item.id === readButton.dataset.read
            );

            if (notification) {
                notification.read = !notification.read;
            }

            save();
            renderAll();

            return;
        }


        const copyButton =
            event.target.closest("[data-copy]");

        if (copyButton) {

            const notification = data.notifications.find(
                item => item.id === copyButton.dataset.copy
            );

            if (notification) {
                copyText(notification.body);
            }

            return;
        }


        const shareButton =
            event.target.closest("[data-share]");

        if (shareButton) {

            const notification = data.notifications.find(
                item => item.id === shareButton.dataset.share
            );

            if (notification) {
                shareText(notification.body);
            }

            return;
        }


        const ticketDetail =
            event.target.closest("[data-ticket-detail]");

        if (ticketDetail) {
            showTicket(ticketDetail.dataset.ticketDetail);
            return;
        }


        const tab =
            event.target.closest("[data-admin-tab]");

        if (tab) {

            adminTab = tab.dataset.adminTab;

            renderAdmin();

            return;
        }


        const updateTransaction =
            event.target.closest("[data-update-transaction]");

        if (updateTransaction) {

            const t = transaction(
                updateTransaction.dataset.updateTransaction
            );

            if (!t) return;

            const select = $(
                `[data-status-for="${CSS.escape(t.id)}"]`
            );

            const nextStatus = select.value;
            const oldStatus = t.status;


            if (nextStatus !== oldStatus) {

                t.status = nextStatus;

                t.note = `Status updated from ${oldStatus} to ${nextStatus}.`;

                generateStatusMessage(t);

                save();

                renderAll();

                toast("Refund status updated and customer notified.");
            }

            return;
        }


        const updateTicket =
            event.target.closest("[data-update-ticket]");

        if (updateTicket) {

            const ticket = data.tickets.find(
                item => item.id === updateTicket.dataset.updateTicket
            );

            if (!ticket) return;


            const select = $(
                `[data-ticket-status="${CSS.escape(ticket.id)}"]`
            );

            const nextStatus = select.value;


            if (ticket.status !== nextStatus) {

                ticket.status = nextStatus;

                ticket.activity.push({

                    text: `Status changed to ${nextStatus}`,

                    date: nowISO()

                });


                if (nextStatus === "Resolved") {

                    ticket.replies.push({

                        text: "Your concern has been marked as resolved. Thank you for your patience.",

                        from: "Solution Support",

                        date: nowISO()

                    });
                }


                save();

                renderAll();

                toast("Ticket status updated.");
            }

            return;
        }


        const replyButton =
            event.target.closest("[data-reply]");

        if (replyButton) {

            const ticket = data.tickets.find(
                item => item.id === replyButton.dataset.reply
            );

            if (!ticket) return;


            const input = $(
                "#reply-" + CSS.escape(ticket.id)
            );

            const message = input.value.trim();


            if (!message) {

                toast("Write a reply first.");

                return;
            }


            ticket.replies.push({

                text: message,

                from: "Solution Support",

                date: nowISO()

            });


            ticket.activity.push({

                text: "Support team replied",

                date: nowISO()

            });


            save();

            renderAll();

            toast("Reply sent to ticket.");

            return;
        }

    });


    // ==========================================
    // 20. SEARCH TRANSACTIONS
    // ==========================================

    $("#transactionSearch").addEventListener(
        "input",
        event => {
            renderRefunds(event.target.value);
        }
    );


    // ==========================================
    // 21. MARK ALL NOTIFICATIONS AS READ
    // ==========================================

    $("#markAllRead").addEventListener("click", () => {

        data.notifications.forEach(notification => {
            notification.read = true;
        });

        save();

        renderAll();

        toast("All updates marked as read.");
    });


    // ==========================================
    // 22. CREATE SUPPORT TICKET
    // ==========================================

    $("#ticketForm").addEventListener("submit", event => {

        event.preventDefault();


        const transactionId =
            $("#ticketTransaction").value;

        const category =
            $("#ticketCategory").value;

        const description =
            $("#ticketDescription").value.trim();


        if (
            !transactionId ||
            !category ||
            description.length < 10
        ) {

            toast("Please complete all fields (10 characters minimum).");

            return;
        }


        const ticket = {

            id: uid("TKT"),

            transactionId,

            category,

            description,

            status: "Open",

            created: nowISO(),

            replies: [],

            activity: [
                {
                    text: "Ticket created",
                    date: nowISO()
                }
            ]

        };


        data.tickets.unshift(ticket);

        save();

        event.target.reset();

        renderAll();

        toast("Ticket " + ticket.id + " created successfully.");

    });


    // ==========================================
    // 23. ADMIN MODE TOGGLE
    // ==========================================

    $("#adminToggle").addEventListener("click", () => {

        data.admin = !data.admin;

        save();

        renderAdmin();

        toast(
            data.admin
                ? "Demo admin mode enabled."
                : "Demo admin mode disabled."
        );
    });


    // ==========================================
    // 24. UPDATE PROFILE NAME
    // ==========================================

    $("#nameInput").addEventListener("change", event => {

        // Keep the requested demo customer name fixed.
        data.customer = DEFAULT_CUSTOMER;

        event.target.value = DEFAULT_CUSTOMER;

        renderAll();

        toast("Customer name is set to XYZ_CUSTOMER.");
    });


    // ==========================================
    // 25. RESET DEMO DATA
    // ==========================================

    $("#resetData").addEventListener("click", () => {

        const confirmed = confirm(
            "Reset all Solution demo changes and restore the original sample data?"
        );

        if (!confirmed) return;


        data = seed();

        save();

        selectedRefund = null;

        renderAll();

        navigate("home");

        toast("Demo data has been reset.");
    });


    // ==========================================
    // 26. CLOSE MODAL
    // ==========================================

    $("#modalBackdrop").addEventListener("click", event => {

        if (event.target.id === "modalBackdrop") {
            event.currentTarget.classList.add("hidden");
        }
    });


    // ==========================================
    // 27. PHONE STATUS BAR TIME
    // ==========================================

    function updateClock() {

        $("#statusTime").textContent =
            new Date().toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false
            });
    }


    // ==========================================
    // 28. INITIALIZE APPLICATION
    // ==========================================

    save();

    updateClock();

    renderAll();

    navigate("home");

})();
