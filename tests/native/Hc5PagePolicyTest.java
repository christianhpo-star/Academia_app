package br.com.forja.app;
public class Hc5PagePolicyTest {
    static int checks;
    static void ok(boolean yes){checks++;if(!yes)throw new AssertionError("case "+checks);}
    public static void main(String[] args){
        Hc5PagePolicy p=new Hc5PagePolicy();ok(p.page(1,4));ok(p.record("a"));ok(p.page(1,-1));ok(p.record("b"));ok(p.complete());
        p=new Hc5PagePolicy();ok(p.page(0,-1));ok(p.complete());
        p=new Hc5PagePolicy();ok(p.page(2,-1));ok(p.record("a"));ok(!p.record("a"));ok(!p.complete());
        p=new Hc5PagePolicy();ok(p.page(0,4));ok(!p.page(0,4));
        p=new Hc5PagePolicy();ok(!p.page(101,-1));
        p=new Hc5PagePolicy();ok(p.page(1,-1));ok(!p.complete());ok(!p.record(" "));
        p=new Hc5PagePolicy();for(int i=0;i<10000;i++)if(!p.sample())throw new AssertionError("sample cap early");ok(!p.sample());ok(!p.complete());
        p=new Hc5PagePolicy();for(int i=0;i<4;i++){ok(p.page(100,i));for(int j=0;j<100;j++)if(!p.record(i+"-"+j))throw new AssertionError("identity");}ok(!p.page(100,8));
        System.out.println("PASS HC5 bounded pagination: "+checks+" assertions");
    }
}
