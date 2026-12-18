/*============================================================
  Data Structures - Final Project
  Bank Branch System - browser version

  Same screens, same menus, same rules as the console program.
============================================================*/

(function (root) {
    'use strict';

    // bank rules, change them here only
    var LINE_CAP = 3;
    var UNDO_CAP = 20;
    var LOG_CAP = 100;
    var FIRST_ACC = 5001;
    var FIRST_TNO = 1001;

    function createProgram(io) {
        var write = io.write;
        var writeln = io.writeln;
        var readLine = io.readLine;

        // pads a value with spaces up to n characters
        function pad(v, n) {
            var s = String(v);
            while (s.length < n) {
                s = s + ' ';
            }
            return s;
        }

        // like Integer.parseInt: whole number only, fits in 32 bits
        function toInt(s) {
            if (!/^[+-]?\d+$/.test(s)) {
                return null;
            }
            var v = Number(s);
            if (v > 2147483647 || v < -2147483648) {
                return null;
            }
            return v;
        }

        // ---------------- AccountList ----------------

        function AccountList() {
            this.items = [];
        }

        AccountList.prototype.count = function () {
            return this.items.length;
        };

        // add at the end, account numbers go up so no need to sort
        AccountList.prototype.add = function (no, name) {
            this.items.push({ no: no, name: name, bal: 0 });
        };

        AccountList.prototype.find = function (no) {
            for (var i = 0; i < this.items.length; i++) {
                if (this.items[i].no === no) {
                    return this.items[i];
                }
            }
            return null;
        };

        AccountList.prototype.exists = function (no) {
            return this.find(no) !== null;
        };

        AccountList.prototype.nameOf = function (no) {
            var t = this.find(no);
            if (t === null) {
                return null;
            }
            return t.name;
        };

        AccountList.prototype.balOf = function (no) {
            var t = this.find(no);
            if (t === null) {
                return 0;
            }
            return t.bal;
        };

        AccountList.prototype.addMoney = function (no, amount) {
            var t = this.find(no);
            if (t !== null) {
                t.bal = t.bal + amount;
            }
        };

        AccountList.prototype.subMoney = function (no, amount) {
            var t = this.find(no);
            if (t !== null) {
                t.bal = t.bal - amount;
            }
        };

        AccountList.prototype.remove = function (no) {
            for (var i = 0; i < this.items.length; i++) {
                if (this.items[i].no === no) {
                    this.items.splice(i, 1);
                    return true;
                }
            }
            return false;
        };

        AccountList.prototype.totalMoney = function () {
            var s = 0;
            for (var i = 0; i < this.items.length; i++) {
                s = s + this.items[i].bal;
            }
            return s;
        };

        AccountList.prototype.display = function () {
            if (this.items.length === 0) {
                writeln('No accounts yet.');
                return;
            }
            writeln('Acc No    Holder                 Balance');
            writeln('-----------------------------------------');
            for (var i = 0; i < this.items.length; i++) {
                var t = this.items[i];
                writeln(pad(pad(t.no, 10) + t.name, 31) + t.bal);
            }
            writeln('-----------------------------------------');
            writeln('Accounts: ' + this.items.length);
        };

        // ---------------- TellerLine ----------------

        function TellerLine(cap) {
            this.cap = cap;
            this.acc = new Array(cap);
            this.typ = new Array(cap);
            this.amt = new Array(cap);
            this.front = 0;
            this.size = 0;
        }

        TellerLine.prototype.count = function () {
            return this.size;
        };

        TellerLine.prototype.isFull = function () {
            return this.size === this.cap;
        };

        TellerLine.prototype.isEmpty = function () {
            return this.size === 0;
        };

        // returns the position of the customer, 0 if the line is full
        TellerLine.prototype.enqueue = function (a, t, m) {
            if (this.isFull()) {
                return 0;
            }
            var rear = (this.front + this.size) % this.cap;
            this.acc[rear] = a;
            this.typ[rear] = t;
            this.amt[rear] = m;
            this.size++;
            return this.size;
        };

        TellerLine.prototype.frontAcc = function () {
            if (this.size === 0) {
                return -1;
            }
            return this.acc[this.front];
        };

        TellerLine.prototype.frontTyp = function () {
            if (this.size === 0) {
                return 0;
            }
            return this.typ[this.front];
        };

        TellerLine.prototype.frontAmt = function () {
            if (this.size === 0) {
                return 0;
            }
            return this.amt[this.front];
        };

        // the first customer leaves the line
        TellerLine.prototype.dequeue = function () {
            if (this.size === 0) {
                return;
            }
            this.front = (this.front + 1) % this.cap;
            this.size--;
        };

        TellerLine.prototype.contains = function (no) {
            for (var i = 0; i < this.size; i++) {
                if (this.acc[(this.front + i) % this.cap] === no) {
                    return true;
                }
            }
            return false;
        };

        TellerLine.prototype.display = function () {
            if (this.size === 0) {
                writeln('Line is empty.');
                return;
            }
            writeln('Pos  Acc No    Request       Amount');
            writeln('-----------------------------------');
            for (var i = 0; i < this.size; i++) {
                var p = (this.front + i) % this.cap;
                var t = this.typ[p] === 1 ? 'Deposit' : 'Withdraw';
                writeln(pad(i + 1, 5) + pad(this.acc[p], 9) + pad(t, 14) + this.amt[p]);
            }
            writeln('-----------------------------------');
            writeln('Waiting: ' + this.size);
        };

        // ---------------- UndoStack ----------------

        function UndoStack(cap) {
            this.cap = cap;
            this.tno = new Array(cap);
            this.acc = new Array(cap);
            this.typ = new Array(cap);
            this.amt = new Array(cap);
            this.top = -1;
        }

        UndoStack.prototype.count = function () {
            return this.top + 1;
        };

        UndoStack.prototype.isEmpty = function () {
            return this.top === -1;
        };

        UndoStack.prototype.isFull = function () {
            return this.top === this.cap - 1;
        };

        UndoStack.prototype.push = function (t, a, ty, m) {
            if (this.isFull()) {
                return false;
            }
            this.top++;
            this.tno[this.top] = t;
            this.acc[this.top] = a;
            this.typ[this.top] = ty;
            this.amt[this.top] = m;
            return true;
        };

        UndoStack.prototype.peekTno = function () {
            if (this.isEmpty()) {
                return 0;
            }
            return this.tno[this.top];
        };

        UndoStack.prototype.peekAcc = function () {
            if (this.isEmpty()) {
                return 0;
            }
            return this.acc[this.top];
        };

        UndoStack.prototype.peekTyp = function () {
            if (this.isEmpty()) {
                return 0;
            }
            return this.typ[this.top];
        };

        UndoStack.prototype.peekAmt = function () {
            if (this.isEmpty()) {
                return 0;
            }
            return this.amt[this.top];
        };

        UndoStack.prototype.pop = function () {
            if (this.isEmpty()) {
                return;
            }
            this.top--;
        };

        // used by close account: the account must not have a transaction here
        UndoStack.prototype.contains = function (no) {
            for (var i = 0; i <= this.top; i++) {
                if (this.acc[i] === no) {
                    return true;
                }
            }
            return false;
        };

        UndoStack.prototype.display = function () {
            if (this.isEmpty()) {
                writeln('Undo history is empty.');
                return;
            }
            writeln('Order  Trans No   Acc No   Type       Amount');
            writeln('---------------------------------------------');
            var k = 1;
            for (var i = this.top; i >= 0; i--) {
                var t = this.typ[i] === 1 ? 'Deposit' : 'Withdraw';
                writeln(pad(k, 7) + pad(this.tno[i], 11) + pad(this.acc[i], 9) + pad(t, 11) + this.amt[i]);
                k++;
            }
            writeln('---------------------------------------------');
            writeln('History size: ' + this.count());
        };

        // ---------------- TransLog ----------------

        function TransLog(cap) {
            this.cap = cap;
            this.tno = new Array(cap);
            this.acc = new Array(cap);
            this.typ = new Array(cap);
            this.amt = new Array(cap);
            this.st = new Array(cap);
            this.n = 0;
        }

        TransLog.prototype.count = function () {
            return this.n;
        };

        TransLog.prototype.isFull = function () {
            return this.n === this.cap;
        };

        // always added at the end, the numbers go up so the array stays sorted
        TransLog.prototype.add = function (t, a, ty, m) {
            if (this.isFull()) {
                return false;
            }
            this.tno[this.n] = t;
            this.acc[this.n] = a;
            this.typ[this.n] = ty;
            this.amt[this.n] = m;
            this.st[this.n] = 0;
            this.n++;
            return true;
        };

        TransLog.prototype.getTno = function (i) {
            return this.tno[i];
        };

        TransLog.prototype.getAcc = function (i) {
            return this.acc[i];
        };

        TransLog.prototype.getTyp = function (i) {
            return this.typ[i];
        };

        TransLog.prototype.getAmt = function (i) {
            return this.amt[i];
        };

        TransLog.prototype.getSt = function (i) {
            return this.st[i];
        };

        TransLog.prototype.reversedCount = function () {
            var c = 0;
            for (var i = 0; i < this.n; i++) {
                if (this.st[i] === 1) {
                    c++;
                }
            }
            return c;
        };

        // an undone transaction stays in the log, we only change the status
        TransLog.prototype.markReversed = function (t) {
            for (var i = 0; i < this.n; i++) {
                if (this.tno[i] === t) {
                    this.st[i] = 1;
                    return;
                }
            }
        };

        // linear search, the account numbers are not sorted in the log
        // idx[0] = how many found, the positions are in idx[1..]
        TransLog.prototype.linearSearch = function (a, idx) {
            var c = 0;
            var k = 0;
            for (var i = 0; i < this.n; i++) {
                c++;
                if (this.acc[i] === a) {
                    k++;
                    idx[k] = i;
                }
            }
            idx[0] = k;
            return c;
        };

        // binary search, the log is sorted by transaction number
        // idx[0] = position or -1
        TransLog.prototype.binarySearch = function (t, idx) {
            var low = 0;
            var high = this.n - 1;
            var c = 0;
            while (low <= high) {
                var mid = Math.floor((low + high) / 2);
                c++;
                if (this.tno[mid] === t) {
                    idx[0] = mid;
                    return c;
                } else if (this.tno[mid] < t) {
                    low = mid + 1;
                } else {
                    high = mid - 1;
                }
            }
            idx[0] = -1;
            return c;
        };

        TransLog.prototype.display = function () {
            if (this.n === 0) {
                writeln('No transactions yet.');
                return;
            }
            writeln('Trans No  Acc No   Type        Amount    Status');
            writeln('-----------------------------------------------');
            for (var i = 0; i < this.n; i++) {
                var t = this.typ[i] === 1 ? 'Deposit' : 'Withdraw';
                var s = this.st[i] === 1 ? 'Reversed' : 'Done';
                writeln(pad(this.tno[i], 10) + pad(this.acc[i], 9) + pad(t, 12)
                        + pad(this.amt[i], 10) + s);
            }
            writeln('-----------------------------------------------');
            writeln('Transactions: ' + this.n + '   Reversed: ' + this.reversedCount());
        };

        // ---------------- Bank ----------------

        function Bank() {
            this.accounts = new AccountList();
            this.line = new TellerLine(LINE_CAP);
            this.undo = new UndoStack(UNDO_CAP);
            this.log = new TransLog(LOG_CAP);
            this.nextAcc = FIRST_ACC;
            this.nextTno = FIRST_TNO;
        }

        // gives the next account number and adds the account with balance 0
        Bank.prototype.openAccount = function (name) {
            var no = this.nextAcc;
            this.nextAcc++;
            this.accounts.add(no, name);
            return no;
        };

        // 0 ok, 1 not found, 2 balance not zero, 3 in the line, 4 in undo stack
        Bank.prototype.closeAccount = function (no) {
            if (!this.accounts.exists(no)) {
                return 1;
            }
            if (this.accounts.balOf(no) !== 0) {
                return 2;
            }
            if (this.line.contains(no)) {
                return 3;
            }
            if (this.undo.contains(no)) {
                return 4;
            }
            this.accounts.remove(no);
            return 0;
        };

        // returns the position in the line, -1 account not found, -2 line full
        Bank.prototype.joinLine = function (no, typ, amt) {
            if (!this.accounts.exists(no)) {
                return -1;
            }
            if (this.line.isFull()) {
                return -2;
            }
            return this.line.enqueue(no, typ, amt);
        };

        // 0 ok, 1 no customers, 2 insufficient balance, 3 undo full, 4 log full
        Bank.prototype.serveNext = function () {
            if (this.line.isEmpty()) {
                return 1;
            }
            var a = this.line.frontAcc();
            var ty = this.line.frontTyp();
            var m = this.line.frontAmt();
            var req = ty === 1 ? 'Deposit' : 'Withdraw';
            writeln('Serving account ' + a + ' - ' + this.accounts.nameOf(a) + ' - ' + req + ' ' + m);
            if (ty === 2 && m > this.accounts.balOf(a)) {
                // refused, the customer leaves the line and gets no number
                this.line.dequeue();
                return 2;
            }
            if (this.undo.isFull()) {
                return 3;
            }
            if (this.log.isFull()) {
                return 4;
            }
            var t = this.nextTno;
            this.nextTno++;
            if (ty === 1) {
                this.accounts.addMoney(a, m);
            } else {
                this.accounts.subMoney(a, m);
            }
            this.log.add(t, a, ty, m);
            this.undo.push(t, a, ty, m);
            this.line.dequeue();
            writeln('Receipt');
            writeln('  Trans No : ' + t);
            writeln('  Account  : ' + a);
            writeln('  Amount   : ' + m + ' (' + req + ')');
            writeln('  New bal  : ' + this.accounts.balOf(a));
            return 0;
        };

        // 0 ok, 1 nothing to undo
        Bank.prototype.undoLast = function () {
            if (this.undo.isEmpty()) {
                return 1;
            }
            var t = this.undo.peekTno();
            var a = this.undo.peekAcc();
            var ty = this.undo.peekTyp();
            var m = this.undo.peekAmt();
            if (ty === 1) {
                this.accounts.subMoney(a, m);
            } else {
                this.accounts.addMoney(a, m);
            }
            this.undo.pop();
            this.log.markReversed(t);
            var req = ty === 1 ? 'Deposit' : 'Withdraw';
            writeln('Undone transaction ' + t);
            writeln('  Account  : ' + a + ' - ' + this.accounts.nameOf(a));
            writeln('  Amount   : ' + m + ' (' + req + ')');
            writeln('  New bal  : ' + this.accounts.balOf(a));
            return 0;
        };

        Bank.prototype.dashboard = function () {
            writeln('Dashboard');
            writeln('-----------------------------------');
            writeln('Accounts          : ' + this.accounts.count());
            writeln('Total money       : ' + this.accounts.totalMoney());
            writeln('Customers waiting : ' + this.line.count());
            if (this.line.isEmpty()) {
                writeln('Front account     : none');
            } else {
                writeln('Front account     : ' + this.line.frontAcc()
                        + ' - ' + this.accounts.nameOf(this.line.frontAcc()));
            }
            writeln('Undo history size : ' + this.undo.count());
            if (this.undo.isEmpty()) {
                writeln('Top transaction   : none');
            } else {
                writeln('Top transaction   : ' + this.undo.peekTno());
            }
            writeln('Transactions      : ' + this.log.count());
            writeln('Reversed          : ' + this.log.reversedCount());
            writeln('-----------------------------------');
            writeln();
            writeln('Teller line');
            this.line.display();
            writeln();
            writeln('Undo history');
            this.undo.display();
            writeln();
            writeln('Transaction log');
            this.log.display();
        };

        // ---------------- screens ----------------

        async function adminMenu(b) {
            while (true) {
                writeln();
                writeln('---- Admin ----');
                writeln('1. Open account');
                writeln('2. Close account');
                writeln('3. View accounts');
                writeln('4. Serve next customer');
                writeln('5. Undo last transaction');
                writeln('6. Dashboard');
                writeln('7. Back');
                var c = await readMenu(1, 7);
                if (c === 1) {
                    await openScreen(b);
                } else if (c === 2) {
                    await closeScreen(b);
                } else if (c === 3) {
                    writeln();
                    b.accounts.display();
                    await waitKey();
                } else if (c === 4) {
                    writeln();
                    await serveScreen(b);
                } else if (c === 5) {
                    writeln();
                    await undoScreen(b);
                } else if (c === 6) {
                    writeln();
                    b.dashboard();
                    await waitKey();
                } else if (c === 7) {
                    return;
                }
            }
        }

        // screen 3
        async function openScreen(b) {
            while (true) {
                writeln();
                writeln('--- Open account ---');
                var name = await readName();
                var no = b.openAccount(name);
                writeln('Account opened. Account number is ' + no + ' and the balance is 0.');
                writeln('1. Open another    0. Stop');
                var c = await readMenu(0, 1);
                if (c !== 1) {
                    return;
                }
            }
        }

        // screen 4
        async function closeScreen(b) {
            while (true) {
                writeln();
                writeln('--- Close account ---');
                var no = await readInt('Account number: ');
                var r = b.closeAccount(no);
                if (r === 0) {
                    writeln('Account ' + no + ' closed.');
                } else if (r === 1) {
                    writeln('Account not found.');
                } else if (r === 2) {
                    writeln('Balance is not zero.');
                } else if (r === 3) {
                    writeln('Customer is waiting in the line.');
                } else {
                    writeln('Account has a transaction that can be undone.');
                }
                writeln('1. Continue    0. Stop');
                var c = await readMenu(0, 1);
                if (c !== 1) {
                    return;
                }
            }
        }

        // screen 6
        async function serveScreen(b) {
            var r = b.serveNext();
            if (r === 1) {
                writeln('No customers waiting.');
            } else if (r === 2) {
                writeln('Insufficient balance.');
                writeln('The customer leaves the line without a transaction.');
            } else if (r === 3) {
                writeln('Undo history is full.');
                writeln('The customer was not served and stays in the line.');
            } else if (r === 4) {
                writeln('Transaction log is full.');
                writeln('The customer was not served and stays in the line.');
            }
            await waitKey();
        }

        // screen 7
        async function undoScreen(b) {
            var r = b.undoLast();
            if (r === 1) {
                writeln('Nothing to undo.');
            }
            await waitKey();
        }

        async function customerMenu(b) {
            while (true) {
                writeln();
                writeln('---- Customer ----');
                writeln('1. Join the teller line');
                writeln('2. Check balance');
                writeln('3. Find transaction');
                writeln('4. Back');
                var c = await readMenu(1, 4);
                if (c === 1) {
                    await joinScreen(b);
                } else if (c === 2) {
                    await balanceScreen(b);
                } else if (c === 3) {
                    await findScreen(b);
                } else if (c === 4) {
                    return;
                }
            }
        }

        // screen 10
        async function joinScreen(b) {
            while (true) {
                writeln();
                writeln('--- Join the teller line ---');
                var no = await readInt('Account number: ');
                var t = 0;
                while (t !== 1 && t !== 2) {
                    writeln('1. Deposit    2. Withdraw');
                    t = await readMenu(1, 2);
                }
                var amt = await readAmount();
                var r = b.joinLine(no, t, amt);
                if (r === -1) {
                    writeln('Account not found.');
                } else if (r === -2) {
                    writeln('Line is full, please come back later.');
                } else {
                    writeln('You are in the line. Position ' + r + ' of ' + LINE_CAP + '.');
                }
                writeln('1. Continue    0. Back');
                var c = await readMenu(0, 1);
                if (c !== 1) {
                    return;
                }
            }
        }

        // screen 11
        async function balanceScreen(b) {
            writeln();
            writeln('--- Check balance ---');
            var no = await readInt('Account number: ');
            if (b.accounts.exists(no)) {
                writeln('Holder : ' + b.accounts.nameOf(no));
                writeln('Balance: ' + b.accounts.balOf(no));
            } else {
                writeln('Account not found.');
            }
            await waitKey();
        }

        // screen 12
        async function findScreen(b) {
            writeln();
            writeln('--- Find transaction ---');
            writeln('1. By account number');
            writeln('2. By transaction number');
            var c = await readMenu(1, 2);
            if (c === 1) {
                var no = await readInt('Account number: ');
                var idx = new Array(LOG_CAP + 1);
                var comp = b.log.linearSearch(no, idx);
                if (idx[0] === 0) {
                    writeln('Not found.');
                } else {
                    writeln('Transactions of account ' + no + ': ' + idx[0]);
                    writeln();
                    for (var i = 1; i <= idx[0]; i++) {
                        printTrans(b, idx[i]);
                    }
                }
                writeln('Comparisons: ' + comp);
            } else if (c === 2) {
                var t = await readInt('Transaction number: ');
                var idx2 = new Array(1);
                var comp2 = b.log.binarySearch(t, idx2);
                if (idx2[0] === -1) {
                    writeln('Not found.');
                } else {
                    printTrans(b, idx2[0]);
                }
                writeln('Comparisons: ' + comp2);
            }
            await waitKey();
        }

        function printTrans(b, i) {
            var t = b.log.getTyp(i) === 1 ? 'Deposit' : 'Withdraw';
            var s = b.log.getSt(i) === 1 ? 'Reversed' : 'Done';
            writeln('Trans ' + b.log.getTno(i) + ' | Acc ' + b.log.getAcc(i)
                    + ' | ' + t + ' ' + b.log.getAmt(i) + ' | ' + s);
        }

        // ---------------- input ----------------

        // reads a choice from 'from' to 'to', -1 if it is wrong
        async function readMenu(from, to) {
            write('Choice: ');
            var s = await readLine();
            var v = toInt(s);
            if (v === null) {
                writeln('Invalid choice');
                await waitKey();
                return -1;
            }
            if (v < from || v > to) {
                writeln('Invalid choice');
                await waitKey();
                return -1;
            }
            return v;
        }

        async function readInt(msg) {
            while (true) {
                write(msg);
                var s = await readLine();
                var v = toInt(s);
                if (v !== null) {
                    return v;
                }
                writeln('Invalid input, enter a whole number.');
            }
        }

        async function readAmount() {
            while (true) {
                write('Amount: ');
                var s = await readLine();
                var v = toInt(s);
                if (v === null) {
                    writeln('Amount must be a positive whole number.');
                    continue;
                }
                if (v <= 0) {
                    writeln('Amount must be a positive whole number.');
                    continue;
                }
                if (v > 1000000) {
                    writeln('The most you can put in one request is 1000000.');
                    continue;
                }
                return v;
            }
        }

        async function readName() {
            while (true) {
                write('Holder name: ');
                var s = await readLine();
                if (s.length === 0) {
                    writeln('Name can not be empty.');
                    continue;
                }
                if (s.length > 40) {
                    writeln('Name is too long, 40 letters is the most.');
                    continue;
                }
                return s;
            }
        }

        async function waitKey() {
            write('Press any key to continue...');
            await readLine();
        }

        async function run() {
            var bank = new Bank();
            while (true) {
                writeln();
                writeln('==== Bank Branch System ====');
                writeln('1. Admin');
                writeln('2. Customer');
                writeln('3. Exit');
                var c = await readMenu(1, 3);
                if (c === 1) {
                    await adminMenu(bank);
                } else if (c === 2) {
                    await customerMenu(bank);
                } else if (c === 3) {
                    writeln('Good bye.');
                    break;
                }
            }
        }

        return { run: run };
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = { createProgram: createProgram };
    } else {
        root.createProgram = createProgram;
    }
})(typeof window !== 'undefined' ? window : this);
