package br.com.forja.app;

public final class Hc4ReadPolicyTest {
    private static final long START = 1_700_000_000_000L, END = START + 86400000L;
    private static final String ORIGIN = "com.sec.android.app.shealth";
    private static int tests;
    private static void check(boolean condition, String label) {
        if (!condition) throw new AssertionError(label);
    }
    private static Hc4ReadPolicy p() { return new Hc4ReadPolicy(START, END); }
    private static Hc4ReadPolicy.Row row(Hc4ReadPolicy a, String id) {
        return a.row(ORIGIN,id,START+1,START+1000,START+1000,-180,-180);
    }
    private static void pass(String name) { tests++; System.out.println("PASS "+name); }
    public static void main(String[] args) {
        Hc4ReadPolicy a = p();
        check(a.page(1,11) && row(a,"1")==Hc4ReadPolicy.Row.ACCEPT && !a.complete(),"first page");
        check(a.page(1,-1) && row(a,"2")==Hc4ReadPolicy.Row.ACCEPT && a.complete(),"terminal page");
        check(a.pages()==2 && a.accepted()==2,"counts"); pass("two pages");
        a=p(); check(a.page(0,-1)&&a.complete()&&a.accepted()==0,"empty"); pass("empty terminal read");
        a=p(); check(a.page(0,7)&&!a.page(0,7)&&!a.complete(),"cycle"); pass("token cycle");
        a=p(); for(int i=0;i<5;i++){
            check(a.page(100,i==4?-1:i+20),"cap pages");
            for(int j=0;j<100;j++)check(row(a,"r"+i+"_"+j)==Hc4ReadPolicy.Row.ACCEPT,"cap rows");
        }
        check(a.complete()&&a.accepted()==500,"cap terminal"); pass("500 terminal records");
        a=p();for(int i=0;i<4;i++){check(a.page(100,i+1),"before cap");for(int j=0;j<100;j++)row(a,"r"+i+"_"+j);}
        check(!a.page(100,5)&&!a.complete(),"continuation at cap"); pass("limit with continuation");
        a=p();for(int i=0;i<9;i++)check(a.page(0,i),"empty continuation");
        check(!a.page(0,99)&&!a.complete(),"page bound"); pass("bounded empty pages");
        a=p();check(a.page(1,-1)&&a.row(ORIGIN,"boundary",START-1000,START+1000,START+1000,null,null)==Hc4ReadPolicy.Row.ACCEPT&&a.complete()&&a.unknownOffsets()==1,"boundary");
        pass("cross boundary, missing offset");
        a=p();check(a.page(1,-1)&&a.row(ORIGIN,"ongoing",START+1,END+1,START+1,-180,-180)==Hc4ReadPolicy.Row.ONGOING&&a.complete()&&a.ongoing()==1,"ongoing");pass("ongoing separated");
        a=p();check(a.page(2,-1)&&row(a,"x")==Hc4ReadPolicy.Row.ACCEPT&&row(a,"x")==Hc4ReadPolicy.Row.INVALID&&!a.complete(),"duplicate");pass("duplicate identity");
        a=p();check(a.page(1,-1)&&a.row("invalid","x",START+1,START+2,START+2,null,null)==Hc4ReadPolicy.Row.INVALID&&!a.complete(),"invalid origin");pass("invalid identity");
        a=p();check(a.page(1,-1)&&a.row(ORIGIN,"x",START+1,START+2,END+1,null,null)==Hc4ReadPolicy.Row.INVALID&&!a.complete(),"modified");pass("revision after snapshot");
        a=p();check(a.page(1,-1)&&!a.complete(),"unprocessed");pass("unprocessed row cannot succeed");
        a=p();check(!a.page(101,-1)&&!a.complete(),"oversized page");pass("oversized page");
        a=p();check(a.page(1,-1)&&a.row(ORIGIN,"x",START+1,START+2,START+2,1081,null)==Hc4ReadPolicy.Row.INVALID&&!a.complete(),"offset");pass("invalid offset");
        System.out.println(tests+"/"+tests+" native policy cases PASS");
    }
}
