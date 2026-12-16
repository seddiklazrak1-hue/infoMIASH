// Enregistreur pas à pas pour Java : un petit programme JDI (l'API de débogage du JDK)
// lance le code de l'élève, avance ligne par ligne et photographie la mémoire.
// Même format de sortie que Recorder dans public/py/harness.py.

export const TRACER_SOURCE = String.raw`
import com.sun.jdi.*;
import com.sun.jdi.connect.*;
import com.sun.jdi.event.*;
import com.sun.jdi.request.*;
import java.util.*;
import java.nio.file.*;

public class RcTracer {
  static final int MAX_EVENTS = 2500, HEAD = 350, TAIL = 250, MAX_ITEMS = 36, MAX_OBJECTS = 60, MAX_FRAMES = 6;
  static final String[] JDK = {"java.*", "javax.*", "jdk.*", "sun.*", "com.sun.*", "__Fmt"};
  static final List<String> steps = new ArrayList<>();
  static final ArrayDeque<String> tail = new ArrayDeque<>();
  static final List<Thread> pumps = new ArrayList<>();
  static int events = 0;
  static boolean stopped = false;
  static final List<Object[]> stack = new ArrayList<>(); // {méthode, dernière ligne}

  static boolean user(Location l) {
    String n = l.declaringType().name();
    for (String p : JDK) if (p.endsWith("*") ? n.startsWith(p.substring(0, p.length() - 1)) : n.equals(p)) return false;
    return true;
  }

  public static void main(String[] a) throws Exception {
    String cp = a[0], mainClass = a[1], entry = a[2];
    LaunchingConnector c = Bootstrap.virtualMachineManager().defaultConnector();
    Map<String, Connector.Argument> args = c.defaultArguments();
    args.get("main").setValue(mainClass);
    args.get("options").setValue("-cp \"" + cp + "\" -Xmx256m -XX:+UseSerialGC");
    VirtualMachine vm = c.launch(args);
    Process proc = vm.process();
    pump(proc.getInputStream(), System.out);
    pump(proc.getErrorStream(), System.err);
    EventRequestManager m = vm.eventRequestManager();
    ClassPrepareRequest cpr = m.createClassPrepareRequest();
    cpr.addClassFilter(mainClass);
    cpr.enable();
    boolean run = true;
    while (run) {
      EventSet set = vm.eventQueue().remove();
      for (Event e : set) {
        try {
          if (e instanceof VMDisconnectEvent || e instanceof VMDeathEvent) { run = false; break; }
          if (e instanceof ClassPrepareEvent) {
            Method me = ((ClassPrepareEvent) e).referenceType().methodsByName(entry).get(0);
            BreakpointRequest b = m.createBreakpointRequest(me.location());
            b.enable();
          } else if (e instanceof BreakpointEvent) {
            ThreadReference t = ((BreakpointEvent) e).thread();
            e.request().disable();
            StepRequest s = m.createStepRequest(t, StepRequest.STEP_LINE, StepRequest.STEP_INTO);
            for (String p : JDK) s.addClassExclusionFilter(p);
            s.enable();
            MethodExitRequest x = m.createMethodExitRequest();
            for (String p : JDK) x.addClassExclusionFilter(p);
            x.addThreadFilter(t);
            x.enable();
            ExceptionRequest er = m.createExceptionRequest(null, true, true);
            er.addThreadFilter(t);
            er.enable();
            onLine(t, true);
          } else if (e instanceof StepEvent) {
            onLine(((StepEvent) e).thread(), false);
          } else if (e instanceof MethodExitEvent) {
            onExit((MethodExitEvent) e, entry, mainClass, m);
          } else if (e instanceof ExceptionEvent) {
            onException((ExceptionEvent) e);
          }
        } catch (IncompatibleThreadStateException | InvalidStackFrameException ex) { /* étape ignorée */ }
        if (events > MAX_EVENTS && !stopped) { stopped = true; run = false; }
      }
      if (stopped) { proc.destroyForcibly(); break; }
      if (run) set.resume();
    }
    StringBuilder b = new StringBuilder("{\"error\":null,\"stopped\":" + stopped + ",\"steps\":[");
    int hidden = events - steps.size() - tail.size();
    boolean first = true;
    for (String s : steps) { if (!first) b.append(","); first = false; b.append(s); }
    boolean firstTail = true;
    for (String s : tail) {
      b.append(",");
      if (firstTail && hidden > 0) b.append("{\"gap\":" + hidden + "," + s.substring(1)); else b.append(s);
      firstTail = false;
    }
    Files.writeString(Path.of(a[3]), b.append("]}").toString());
    if (!stopped) proc.waitFor();
    for (Thread t : pumps) t.join(1000);
    System.out.flush();
    System.exit(0);
  }

  static void pump(java.io.InputStream in, java.io.PrintStream out) {
    Thread t = new Thread(() -> { try { in.transferTo(out); out.flush(); } catch (java.io.IOException ex) { } });
    t.start();
    pumps.add(t);
  }

  static List<StackFrame> userFrames(ThreadReference t) throws IncompatibleThreadStateException {
    List<StackFrame> r = new ArrayList<>();
    int n = Math.min(t.frameCount(), 400);
    for (StackFrame f : t.frames(0, n)) if (user(f.location()) && !(f.location().method().name().equals("main") && f.location().declaringType().name().equals("__Runner"))) r.add(0, f);
    return r;
  }

  static void onLine(ThreadReference t, boolean start) {
    List<StackFrame> fs;
    try { fs = userFrames(t); } catch (IncompatibleThreadStateException ex) { return; }
    if (fs.isEmpty()) return;
    StackFrame top = fs.get(fs.size() - 1);
    Method me = top.location().method();
    int line = top.location().lineNumber();
    while (stack.size() > fs.size()) stack.remove(stack.size() - 1);
    boolean call = stack.size() < fs.size() || !stack.get(stack.size() - 1)[0].equals(me);
    if (call) {
      if (stack.size() == fs.size()) stack.remove(stack.size() - 1);
      int from = stack.isEmpty() ? line : (Integer) stack.get(stack.size() - 1)[1];
      boolean test = !stack.isEmpty() && isTest((Method) stack.get(stack.size() - 1)[0]);
      while (stack.size() < fs.size()) stack.add(new Object[] {fs.get(stack.size()).location().method(), fs.get(stack.size()).location().lineNumber()});
      if (!isTest(me)) record(test ? me.location().lineNumber() : from, "call", fs, null, false, null);
    } else {
      Object[] s = stack.get(stack.size() - 1);
      if (!isTest(me)) record((Integer) s[1], "line", fs, null, false, null);
      s[1] = line;
    }
  }

  static boolean isTest(Method m) { return m.declaringType().name().equals("__Runner"); }

  static void onExit(MethodExitEvent e, String entry, String mainClass, EventRequestManager m) throws IncompatibleThreadStateException {
    List<StackFrame> fs = userFrames(e.thread());
    Method me = e.method();
    boolean end = me.name().equals(entry) && me.declaringType().name().equals(mainClass);
    if (end && isTest(me)) {
      Snap s = new Snap();
      String v = s.val(e.returnValue());
      events++;
      add("{\"line\":0,\"ev\":\"end\",\"fn\":\"résultat\",\"frames\":[{\"fn\":\"résultat\",\"vars\":[[\"obtenu\"," + v + "]]}],\"heap\":" + s.heap() + "}");
    } else if (!fs.isEmpty() && !isTest(me)) {
      int line = e.location().lineNumber();
      boolean isVoid = me.returnTypeName().equals("void");
      record(line, "return", fs, isVoid ? null : e.returnValue(), !isVoid, null);
    }
    if (end) { for (StepRequest s : m.stepRequests()) s.disable(); for (MethodExitRequest s : m.methodExitRequests()) s.disable(); for (ExceptionRequest s : m.exceptionRequests()) s.disable(); }
  }

  static void onException(ExceptionEvent e) throws IncompatibleThreadStateException {
    List<StackFrame> fs = userFrames(e.thread());
    if (fs.isEmpty() || isTest(fs.get(fs.size() - 1).location().method())) return;
    // Les exceptions internes au JDK, rattrapées par le JDK, ne regardent pas l'élève.
    if (e.catchLocation() != null && !user(e.catchLocation())) return;
    String n = e.exception().referenceType().name();
    n = n.substring(n.lastIndexOf('.') + 1);
    Value d = field(e.exception(), "detailMessage");
    record(fs.get(fs.size() - 1).location().lineNumber(), "error", fs, null, false, n + (d instanceof StringReference ? ": " + ((StringReference) d).value() : ""));
  }

  static Value field(ObjectReference o, String name) {
    Field f = o.referenceType().fieldByName(name);
    return f == null ? null : o.getValue(f);
  }

  static void add(String s) {
    if (steps.size() < HEAD) steps.add(s);
    else { tail.add(s); if (tail.size() > TAIL) tail.removeFirst(); }
  }

  static void record(int line, String ev, List<StackFrame> fs, Value ret, boolean hasRet, String msg) {
    events++;
    Snap s = new Snap();
    StringBuilder b = new StringBuilder("{\"line\":" + line + ",\"ev\":\"" + ev + "\",\"frames\":[");
    String fn = "";
    boolean first = true;
    for (StackFrame f : fs.subList(Math.max(0, fs.size() - MAX_FRAMES), fs.size())) {
      Method me = f.location().method();
      String cls = me.declaringType().name();
      fn = isTest(me) ? "(test)" : me.isConstructor() ? "new " + cls : me.name();
      StringBuilder vs = new StringBuilder();
      ObjectReference self = f.thisObject();
      if (self != null) vs.append("[\"this\"," + s.val(self) + "]");
      try {
        Map<LocalVariable, Value> vals = f.getValues(f.visibleVariables());
        for (LocalVariable v : f.visibleVariables()) {
          if (v.name().equals("args") && me.name().equals("main")) continue;
          if (vs.length() > 0) vs.append(",");
          vs.append("[" + q(v.name()) + "," + s.val(vals.get(v)) + "]");
        }
      } catch (AbsentInformationException ex) { }
      if (!first) b.append(",");
      first = false;
      b.append("{\"fn\":" + q(fn) + ",\"vars\":[" + vs + "]}");
    }
    b.append("],\"fn\":" + q(fn));
    if (hasRet) b.append(",\"ret\":" + s.val(ret));
    if (msg != null) b.append(",\"msg\":" + q(msg));
    b.append(",\"heap\":" + s.heap() + "}");
    add(b.toString());
  }

  static String q(String s) {
    StringBuilder b = new StringBuilder("\"");
    for (char c : s.toCharArray()) {
      if (c == '"' || c == '\\') b.append('\\').append(c);
      else if (c < 32 || Character.isSurrogate(c)) b.append(String.format("\\u%04x", (int) c));
      else b.append(c);
    }
    return b.append("\"").toString();
  }

  /** Instantané : références numérotées, puis contenu des objets atteignables. */
  static class Snap {
    final Map<String, String> done = new LinkedHashMap<>();
    final ArrayDeque<ObjectReference> todo = new ArrayDeque<>();
    final Set<Long> seen = new HashSet<>();

    String simple(String s) { return "[\"v\"," + q(s.length() > 60 ? s.substring(0, 57) + "…" : s) + "]"; }

    String val(Value v) {
      if (v == null) return simple("null");
      if (v instanceof CharValue) return simple("'" + ((CharValue) v).value() + "'");
      if (v instanceof PrimitiveValue) return simple(v.toString());
      if (v instanceof StringReference) return simple("\"" + ((StringReference) v).value() + "\"");
      ObjectReference o = (ObjectReference) v;
      String n = o.referenceType().name();
      if (n.matches("java\\.lang\\.(Integer|Double|Long|Float|Short|Byte|Boolean|Character)")) return val(field(o, "value"));
      if (n.equals("java.lang.StringBuilder") || n.equals("java.lang.StringBuffer")) return simple("\"" + text(o) + "\"");
      boolean known = o instanceof ArrayReference || user(o.referenceType()) || map(o) || n.equals("java.util.ArrayList") || n.equals("java.util.Arrays$ArrayList") || n.equals("java.util.LinkedList") || n.endsWith("HashSet") || n.equals("java.util.TreeSet");
      if (!known) return simple(n.substring(n.lastIndexOf('.') + 1));
      if (o.referenceType() instanceof ClassType && ((ClassType) o.referenceType()).isEnum()) return simple(((StringReference) field(o, "name")).value());
      if (seen.add(o.uniqueID())) {
        if (seen.size() > MAX_OBJECTS) return simple("…");
        todo.add(o);
      }
      return "[\"r\",\"" + o.uniqueID() + "\"]";
    }

    static boolean user(ReferenceType t) {
      String n = t.name();
      for (String p : JDK) if (p.endsWith("*") && n.startsWith(p.substring(0, p.length() - 1))) return false;
      return true;
    }

    static boolean map(ObjectReference o) {
      String n = o.referenceType().name();
      return n.equals("java.util.HashMap") || n.equals("java.util.LinkedHashMap") || n.equals("java.util.TreeMap");
    }

    static String text(ObjectReference o) {
      ArrayReference a = (ArrayReference) field(o, "value");
      int count = ((IntegerValue) field(o, "count")).value();
      boolean latin = ((ByteValue) field(o, "coder")).value() == 0;
      byte[] b = new byte[latin ? count : count * 2];
      for (int i = 0; i < Math.min(b.length, 400); i++) b[i] = ((ByteValue) a.getValue(i)).value();
      return new String(b, latin ? java.nio.charset.StandardCharsets.ISO_8859_1
        : java.nio.ByteOrder.nativeOrder() == java.nio.ByteOrder.LITTLE_ENDIAN ? java.nio.charset.StandardCharsets.UTF_16LE : java.nio.charset.StandardCharsets.UTF_16BE);
    }

    static void tree(ObjectReference n, List<Value[]> out) {
      if (n == null) return;
      tree((ObjectReference) field(n, "left"), out);
      out.add(new Value[] {field(n, "key"), field(n, "value")});
      tree((ObjectReference) field(n, "right"), out);
    }

    static List<Value[]> entries(ObjectReference o) {
      List<Value[]> r = new ArrayList<>();
      String n = o.referenceType().name();
      if (n.endsWith("TreeMap")) { tree((ObjectReference) field(o, "root"), r); return r; }
      if (n.endsWith("LinkedHashMap")) {
        for (ObjectReference e = (ObjectReference) field(o, "head"); e != null; e = (ObjectReference) field(e, "after")) r.add(new Value[] {field(e, "key"), field(e, "value")});
        return r;
      }
      ArrayReference t = (ArrayReference) field(o, "table");
      if (t != null) for (Value v : t.getValues())
        for (ObjectReference e = (ObjectReference) v; e != null; e = (ObjectReference) field(e, "next")) r.add(new Value[] {field(e, "key"), field(e, "value")});
      return r;
    }

    String key(Value k) {
      String s = val(k);
      if (s.startsWith("[\"v\",")) return s.substring(5, s.length() - 1);
      return q(((ObjectReference) k).referenceType().name());
    }

    void fill(ObjectReference o) {
      String n = o.referenceType().name();
      String shown = n.substring(n.lastIndexOf('.') + 1).replace("Arrays$", "");
      List<String> it = new ArrayList<>();
      int size = 0;
      String kind;
      if (map(o)) {
        kind = "dict";
        List<Value[]> es = entries(o);
        size = es.size();
        for (Value[] e : es.subList(0, Math.min(size, MAX_ITEMS))) it.add("[" + key(e[0]) + "," + val(e[1]) + "]");
      } else if (n.endsWith("Set")) {
        kind = "set";
        ObjectReference inner = (ObjectReference) field(o, n.endsWith("TreeSet") ? "m" : "map");
        List<Value[]> es = entries(inner);
        size = es.size();
        for (Value[] e : es.subList(0, Math.min(size, MAX_ITEMS))) it.add(val(e[0]));
      } else if (o instanceof ArrayReference || n.startsWith("java.util.")) {
        kind = "list";
        List<Value> vs = new ArrayList<>();
        if (o instanceof ArrayReference) vs = ((ArrayReference) o).length() == 0 ? vs : ((ArrayReference) o).getValues();
        else if (n.equals("java.util.LinkedList")) for (ObjectReference e = (ObjectReference) field(o, "first"); e != null; e = (ObjectReference) field(e, "next")) vs.add(field(e, "item"));
        else if (n.equals("java.util.ArrayList")) { int k = ((IntegerValue) field(o, "size")).value(); ArrayReference d = (ArrayReference) field(o, "elementData"); if (k > 0) vs = d.getValues(0, k); }
        else { ArrayReference d = (ArrayReference) field(o, "a"); if (d.length() > 0) vs = d.getValues(); }
        size = vs.size();
        for (Value v : vs.subList(0, Math.min(size, MAX_ITEMS))) it.add(val(v));
      } else {
        kind = "obj";
        for (Field f : o.referenceType().visibleFields()) if (!f.isStatic() && !f.isSynthetic()) it.add("[" + q(f.name()) + "," + val(o.getValue(f)) + "]");
        size = it.size();
      }
      done.put("" + o.uniqueID(), "{\"k\":\"" + kind + "\",\"n\":" + q(shown) + ",\"items\":[" + String.join(",", it) + "],\"more\":" + Math.max(0, size - MAX_ITEMS) + "}");
    }

    String heap() {
      while (!todo.isEmpty()) fill(todo.poll());
      StringBuilder b = new StringBuilder("{");
      boolean first = true;
      for (Map.Entry<String, String> e : done.entrySet()) { if (!first) b.append(","); first = false; b.append("\"" + e.getKey() + "\":" + e.getValue()); }
      return b.append("}").toString();
    }
  }
}
`;
