package art.niulai.android;
import android.content.Context;
import org.json.*;

final class AppState {
    static synchronized void feature(Context c,String key,boolean value){if(!key.equals("petEnabled")&&!key.equals("islandEnabled"))return;try{JSONObject state=load(c);state.put(key,value);save(c,state.toString());}catch(Exception ignored){}}
    static synchronized String existing(Context c){return PetConfig.prefs(c).getString("app_state","");}
    static synchronized JSONObject load(Context c){try{return clean(existing(c));}catch(Exception e){return defaults();}}
    static JSONObject defaults(){try{JSONObject o=new JSONObject();JSONArray stocks=new JSONArray();for(String[] s:new String[][]{{"s_sh000001","上证指数"},{"s_sz399001","深证成指"},{"s_sz399006","创业板指"}}){JSONObject item=new JSONObject();item.put("code",s[0]);item.put("name",s[1]);item.put("cost",0);item.put("shares",0);stocks.put(item);}o.put("stocks",stocks);o.put("selected","s_sh000001");o.put("sound",false);o.put("haptic",true);o.put("motion",true);o.put("private",true);o.put("theme","system");o.put("interval",3);FeatureOptions.copy(o,o);return o;}catch(Exception e){return new JSONObject();}}
    static JSONObject clean(String raw)throws JSONException{
        if(raw==null||raw.length()>32768)throw new JSONException("state size");JSONObject o=new JSONObject(raw);JSONArray input=o.optJSONArray("stocks"),stocks=new JSONArray();java.util.HashSet<String> seen=new java.util.HashSet<>();
        if(input!=null)for(int i=0;i<input.length()&&stocks.length()<20;i++){JSONObject s=input.optJSONObject(i);if(s==null)continue;String code=s.optString("code");if(!NativeMarket.valid(code)||!seen.add(code))continue;JSONObject safe=new JSONObject();safe.put("code",code);String name=s.optString("name",NativeMarket.display(code));safe.put("name",name.substring(0,Math.min(50,name.length())));double cost=s.optDouble("cost",0),shares=s.optDouble("shares",0);safe.put("cost",cost>0&&cost<=1e9?cost:0);safe.put("shares",shares>0&&shares<=1e12?shares:0);stocks.put(safe);}
        if(stocks.length()==0)return defaults();o.put("stocks",stocks);if(!seen.contains(o.optString("selected")))o.put("selected",stocks.getJSONObject(0).getString("code"));
        if (!seen.contains(o.optString("islandSymbol"))) o.put("islandSymbol", "");
        for(String key:new String[]{"sound","haptic","motion","private","smartScene"})o.put(key,o.optBoolean(key,!key.equals("sound")));
        int interval=o.optInt("interval",3);o.put("interval",interval==1||interval==3||interval==5||interval==10||interval==30?interval:3);String theme=o.optString("theme","system");o.put("theme",theme.equals("light")||theme.equals("dark")?theme:"system");FeatureOptions.copy(o,o);return o;
    }
    static JSONObject stock(JSONObject state,String code){
        JSONArray stocks=state.optJSONArray("stocks");
        if(stocks!=null) for(int i=0;i<stocks.length();i++){
            JSONObject stock=stocks.optJSONObject(i);
            if(stock!=null&&stock.optString("code").equals(code))return stock;
        }
        return null;
    }
    static synchronized boolean select(Context c,String code){
        JSONObject state=load(c);
        if(stock(state,code)==null)return false;
        try{state.put("selected",code);save(c,state.toString());return true;}catch(JSONException ignored){return false;}
    }
    static synchronized void save(Context c,String raw){
        try {
            JSONObject previous = load(c), cleaned = clean(raw);
            NewsAlerts.reconcile(previous, cleaned);
            PetConfig.prefs(c).edit().putString("app_state",cleaned.toString()).apply();
            PetConfig.pruneHistory(c,cleaned);
            if (NewsAlerts.subscribed(previous) != NewsAlerts.subscribed(cleaned)) {
                NewsJobService.schedule(c, NewsAlerts.subscribed(cleaned));
            }
        } catch (JSONException ignored) {}
    }
    static synchronized void restoreNewsJob(Context c) {
        JSONObject state = load(c);
        boolean enabled = NewsAlerts.subscribed(state);
        if (enabled) {
            try {
                NewsAlerts.reconcile(state, state);
                PetConfig.prefs(c).edit().putString("app_state", state.toString()).apply();
            } catch (JSONException error) { return; }
        }
        NewsJobService.schedule(c, enabled);
    }
}
