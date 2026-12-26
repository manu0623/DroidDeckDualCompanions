// Arkham Dual Screen: a BmSDK script mod for Batman: Arkham City.
// It connects to DroidDeck's listener on 127.0.0.1, sends one line of state and takes short commands.
// All game access happens on the game thread in OnTick. Socket reads and writes run on a background thread.

using System;
using System.Collections.Concurrent;
using System.Globalization;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using BmSDK;
using BmSDK.BmGame;
using BmSDK.Framework;

[Script]
public class ArkhamDualScreenScript : Script
{
    const string ModId = "arkham-dual-screen";
    const string ModVersion = "1.0.0";

    readonly ConcurrentQueue<string> _outbox = new ConcurrentQueue<string>();
    readonly ConcurrentQueue<string> _inbox = new ConcurrentQueue<string>();
    volatile bool _connected;
    volatile bool _stop;
    Thread _thread;
    string _token;
    int _port;
    long _lastBuildMs;
    long _lastSendMs;
    string _lastState = "";
    string _note = "";
    bool _markPending;
    bool _markOpenedMap;
    int _markTicks;
    bool _markEnable;
    float _markX, _markY, _markZ;
    string _markName = "";
    string _markType = "";
    string _markSub = "";
    string _markCmd = "mark";
    bool _closePending;
    int _closeTicks;
    long _lastCollectedMs;
    string _collectedJson = "[]";
    readonly System.Collections.Generic.List<string> _watchNames = new System.Collections.Generic.List<string>();
    readonly System.Collections.Generic.HashSet<string> _watchSet = new System.Collections.Generic.HashSet<string>();
    int _lastCollectedCount = -1;

    public override void Main()
    {
        _token = Environment.GetEnvironmentVariable("DROIDDECK_COMPANION_TOKEN");
        string portText = Environment.GetEnvironmentVariable("DROIDDECK_COMPANION_PORT");
        int port;
        if (!string.IsNullOrEmpty(_token) && int.TryParse(portText, out port) && port >= 1024 && port <= 65535)
        {
            _port = port;
            _thread = new Thread(IoLoop);
            _thread.IsBackground = true;
            _thread.Name = "ArkhamDualScreen";
            _thread.Start();
            Debug.Log("[arkham-dual-screen] waiting for DroidDeck on 127.0.0.1:" + _port);
        }
        else
        {
            Debug.LogWarning("[arkham-dual-screen] DROIDDECK_COMPANION_TOKEN or DROIDDECK_COMPANION_PORT is missing. The companion stays idle; turn the package off and on again in DroidDeck.");
        }
    }

    public override void OnUnload()
    {
        _stop = true;
        try
        {
            if (_thread != null) _thread.Join(500);
        }
        catch
        {
        }
    }

    void IoLoop()
    {
        while (!_stop)
        {
            TcpClient client = null;
            try
            {
                client = new TcpClient();
                client.NoDelay = true;
                IAsyncResult result = client.BeginConnect("127.0.0.1", _port, null, null);
                if (!result.AsyncWaitHandle.WaitOne(1000))
                {
                    client.Close();
                    Thread.Sleep(2000);
                    continue;
                }
                client.EndConnect(result);
                NetworkStream stream = client.GetStream();
                string first = _token + "\nHELLO\t{\"mod\":\"" + ModId + "\",\"version\":\"" + ModVersion + "\"}\n";
                byte[] hello = Encoding.UTF8.GetBytes(first);
                stream.Write(hello, 0, hello.Length);
                _connected = true;
                _note = "";
                _lastSendMs = 0;

                byte[] bytes = new byte[4096];
                StringBuilder pending = new StringBuilder();
                while (!_stop && client.Connected)
                {
                    string outgoing;
                    while (_outbox.TryDequeue(out outgoing))
                    {
                        if (outgoing == null) continue;
                        byte[] data = Encoding.UTF8.GetBytes(outgoing + "\n");
                        stream.Write(data, 0, data.Length);
                    }
                    Socket socket = client.Client;
                    if (socket.Poll(0, SelectMode.SelectRead))
                    {
                        if (socket.Available == 0) break;
                        int count = socket.Receive(bytes);
                        if (count <= 0) break;
                        pending.Append(Encoding.UTF8.GetString(bytes, 0, count));
                        DrainLines(pending);
                    }
                    else
                    {
                        Thread.Sleep(15);
                    }
                }
            }
            catch (Exception error)
            {
                _note = error.GetType().Name + ": " + error.Message;
            }
            finally
            {
                _connected = false;
                if (client != null)
                {
                    try { client.Close(); } catch { }
                }
            }
            if (!_stop) Thread.Sleep(1500);
        }
    }

    void DrainLines(StringBuilder pending)
    {
        while (true)
        {
            string text = pending.ToString();
            int index = text.IndexOf('\n');
            if (index < 0) return;
            string line = text.Substring(0, index).TrimEnd('\r');
            pending.Remove(0, index + 1);
            if (line.Length == 0) continue;
            if (line.Length > 512) line = line.Substring(0, 512);
            _inbox.Enqueue(line);
        }
    }

    public override void OnTick()
    {
        for (int i = 0; i < 8; i++)
        {
            string line;
            if (!_inbox.TryDequeue(out line)) break;
            HandleCommand(line);
        }
        ProcessPendingMark();
        ProcessClosePending();
        if (!_connected) return;
        long now = Environment.TickCount64;
        if (now - _lastBuildMs < 200) return;
        _lastBuildMs = now;
        string state = BuildState();
        if (state != _lastState || now - _lastSendMs >= 1000)
        {
            _lastState = state;
            _lastSendMs = now;
            _outbox.Enqueue("STATE\t" + state);
        }
    }

    // Page commands: "detective", "gadget <number>", "refresh", "clear",
    // "mark<TAB>x<TAB>y<TAB>z<TAB>type<TAB>subtype<TAB>name".
    void HandleCommand(string line)
    {
        if (line.StartsWith("names\t"))
        {
            bool added = false;
            foreach (string raw in line.Substring(6).Split(','))
            {
                string item = raw.Trim();
                if (item.Length == 0 || item.Length > 96) continue;
                if (_watchSet.Add(item))
                {
                    _watchNames.Add(item);
                    added = true;
                }
            }
            if (added) _lastCollectedMs = 0;
            return;
        }
        if (line == "clear" || line.StartsWith("clear\t") || line.StartsWith("clear "))
        {
            StartMark(false, 0, 0, 0, "", "", "", "clear");
            return;
        }
        if (line == "mark" || line.StartsWith("mark\t"))
        {
            string[] fields = line.Split('\t');
            float x, y, z;
            if (fields.Length < 6
                || !float.TryParse(fields[1], NumberStyles.Float, CultureInfo.InvariantCulture, out x)
                || !float.TryParse(fields[2], NumberStyles.Float, CultureInfo.InvariantCulture, out y)
                || !float.TryParse(fields[3], NumberStyles.Float, CultureInfo.InvariantCulture, out z))
            {
                _outbox.Enqueue("RESULT\tmark\terr\tMissing or bad marker position");
                return;
            }
            string type = fields.Length > 4 ? fields[4] : "";
            string sub = fields.Length > 5 ? fields[5] : "";
            string itemName = fields.Length > 6 ? fields[6] : "";
            if (itemName.Length == 0) itemName = "Companion marker";
            StartMark(true, x, y, z, type, sub, itemName, "mark");
            return;
        }
        string[] parts = line.Split(new char[] { ' ', '\t' }, 3, StringSplitOptions.RemoveEmptyEntries);
        string name = parts.Length > 0 ? parts[0] : "";
        string arg = parts.Length > 1 ? parts[1] : "";
        bool ok = false;
        string message = "";
        try
        {
            RPlayerController pc = Game.GetPlayerController();
            if (name == "refresh")
            {
                _lastState = "";
                ok = true;
                message = "refreshed";
            }
            else if (pc == null)
            {
                message = "No active game";
            }
            else if (name == "detective")
            {
                pc.ToggleForensicMode();
                ok = true;
                message = "Detective Mode toggled";
            }
            else if (name == "gadget")
            {
                int gadget;
                if (int.TryParse(arg, NumberStyles.Integer, CultureInfo.InvariantCulture, out gadget))
                {
                    // pc.SelectGadget takes an index in the HUD quick-select list, not a GadgetListEnum id.
                    // Select the inventory gadget object directly instead.
                    RPawnPlayer pawn = Game.GetPlayerPawn();
                    RInventoryGadget target = null;
                    if (pawn != null)
                    {
                        foreach (var g in pawn.GadgetList)
                        {
                            if (g == null) continue;
                            if (g.GadgetListEnum == gadget)
                            {
                                target = g;
                                break;
                            }
                        }
                    }
                    RInventoryManager inv = pawn != null ? pawn.InvManager as RInventoryManager : null;
                    if (target == null)
                    {
                        message = "Gadget not found";
                    }
                    else if (inv == null)
                    {
                        message = "No inventory manager";
                    }
                    else
                    {
                        // pc.SelectGadget takes a 0-based index in the game's quick-select order,
                        // not a GadgetListEnum id. The order below was checked on the live game:
                        // 0 Batarang, 4 Batclaw, 5 Explosive Gel, 8 REC, 9 Freeze Blast,
                        // 10 Smoke Pellet, 3 Sonic Batarang, 6 Line Launcher, 12 Disruptor, 7 Sequencer.
                        // Robin's Harley Quinn's Revenge gadgets (Shuriken, Bullet Shield, Snap-Flash,
                        // Zip Kick, Explosive Gel, Smoke Pellet) use their own quick-select order, so
                        // select the inventory gadget directly for them.
                        string targetHud = "";
                        try { targetHud = target.GetGadgetClassNameForHUD().ToString(); } catch { }
                        bool robinGadget = targetHud.StartsWith("RRobin") || targetHud.StartsWith("RBatarangRb") ||
                            targetHud.StartsWith("RGooSprayRb") || targetHud.StartsWith("RSmokeBombBm");
                        int[] quickOrder = new int[] { 0, 4, 5, 8, 9, 10, 3, 6, 12, 7 };
                        int quickIndex = robinGadget ? -1 : Array.IndexOf(quickOrder, gadget);
                        if (quickIndex >= 0)
                        {
                            pc.SelectGadget(quickIndex);
                            ok = true;
                            message = "Gadget selected";
                        }
                        else
                        {
                            // Batarang variants and Robin DLC gadgets are not in the main quick-select list.
                            inv.SetCurrentGadget(target, true);
                            ok = true;
                            message = "Gadget selected (variant)";
                        }
                    }
                }
                else
                {
                    message = "Missing gadget number";
                }
            }
            else
            {
                message = "Unknown command";
            }
        }
        catch (Exception error)
        {
            ok = false;
            message = error.GetType().Name + ": " + error.Message;
        }
        _outbox.Enqueue("RESULT\t" + (name.Length > 0 ? name : "?") + "\t" + (ok ? "ok" : "err") + "\t" + Clean(message));
    }

    void StartMark(bool enable, float x, float y, float z, string type, string sub, string name, string command)
    {
        _markEnable = enable;
        _markX = x;
        _markY = y;
        _markZ = z;
        _markType = Clean(type);
        _markSub = Clean(sub);
        _markName = Clean(name);
        _markCmd = command;
        _markOpenedMap = false;
        _markTicks = 0;
        _markPending = true;
    }

    // The map movie is not always reachable through PC.BackScreenMovie. Search the live objects as well.
    RGFxMovieBackScreen FindBackScreen(RPlayerController pc)
    {
        if (pc != null)
        {
            try
            {
                RGFxMovieBackScreen current = pc.BackScreenMovie;
                if (current != null) return current;
            }
            catch { }
        }
        try
        {
            foreach (RGFxMovieBackScreen movie in Game.FindObjects<RGFxMovieBackScreen>())
            {
                if (movie != null) return movie;
            }
        }
        catch { }
        try
        {
#pragma warning disable CS0618
            foreach (RGFxMovieBackScreen movie in GameObject.FindObjectsSlow<RGFxMovieBackScreen>())
            {
                if (movie != null)
                {
                    Debug.Log("[arkham-dual-screen] mark: found back screen movie in object list");
                    return movie;
                }
            }
#pragma warning restore CS0618
        }
        catch (Exception error)
        {
            Debug.LogWarning("[arkham-dual-screen] mark: object list search failed: " + error.GetType().Name + ": " + error.Message);
        }
        return null;
    }

    // Set the waypoint data that the map screen writes, then let the player controller update the HUD marker.
    // This works without opening the map screen (the game tick pauses while the map is open).
    void MarkViaData(RPlayerController pc)
    {
        RPersistentData data = Game.GetGameInfo().PersistentData;
        if (data == null) throw new InvalidOperationException("No game data");
        if (_markEnable)
        {
            TArray<float> wp = data.CustomWaypoint;
            wp.Clear();
            wp.Add(_markX);
            wp.Add(_markY);
            wp.Add(_markZ);
            data.CustomWaypointName = _markName;
            data.RealWaypointName = _markName;
            data.CustomWaypointTypeName = _markType;
            data.CustomWaypoint_Type = (_markType == "Riddle" || _markType == "CWPickup" || _markType == "Camera")
                ? RPersistentData.ECustomWayPointType.CustomWayType_Riddler
                : RPersistentData.ECustomWayPointType.CustomWayType_MapObj;
            data.CustomWaypoint_VisibleFlag = "";
            data.CustomWaypoint_DoneFlag = "";
            TArray<byte> states = data.CustomWaypoint_StatesVisible;
            states.Clear();
            data.CustomWaypoint_NotReached = 1;
        }
        else
        {
            data.CustomWaypoint.Clear();
            data.CustomWaypointName = "";
            data.RealWaypointName = "";
            data.CustomWaypointTypeName = "";
            data.CustomWaypoint_VisibleFlag = "";
            data.CustomWaypoint_DoneFlag = "";
            data.CustomWaypoint_Type = RPersistentData.ECustomWayPointType.CustomWayType_Proximity;
            data.CustomWaypoint_NotReached = 0;
        }
        string drawError = "";
        pc.UpdatePlayerWaypoint();
        try { pc.DrawPlayerWaypoint(); } catch (Exception error) { drawError = error.GetType().Name + ": " + error.Message; }
        RObjectiveMarker marker = pc.PlayerWaypoint;
        string markerInfo = marker == null ? "none"
            : "active=" + marker.IsMarkerActive + " compass=" + marker.AppearOnCompass + " custom=" + marker.IsCustomWaypoint;
        Debug.Log("[arkham-dual-screen] mark data: " + _markEnable + " " + _markName + " wpCount=" + data.CustomWaypoint.Count
            + " notReached=" + data.CustomWaypoint_NotReached + " marker=" + markerInfo
            + (drawError.Length > 0 ? " drawError=" + drawError : ""));
    }

    void ProcessPendingMark()
    {
        if (!_markPending) return;
        RPlayerController pc = null;
        try
        {
            pc = Game.GetPlayerController();
            if (pc == null)
            {
                FinishMark(false, "No active game");
                return;
            }
            RGFxMovieBackScreen movie = FindBackScreen(pc);
            if (movie != null)
            {
                movie.SetCustomWaypoint(_markEnable, _markX, _markY, _markZ, _markName, _markType, _markSub);
                Debug.Log("[arkham-dual-screen] mark movie: " + _markEnable + " " + _markName);
            }
            else
            {
                MarkViaData(pc);
            }
            FinishMark(true, _markEnable ? "Marked in game: " + _markName : "Marker cleared in game");
        }
        catch (Exception error)
        {
            Debug.LogWarning("[arkham-dual-screen] mark error: " + error.GetType().Name + ": " + error.Message);
            FinishMark(false, error.GetType().Name + ": " + error.Message);
        }
    }

    void ProcessClosePending()
    {
        _closePending = false;
    }

    void FinishMark(bool ok, string message)
    {
        string command = _markCmd;
        _markPending = false;
        _outbox.Enqueue("RESULT\t" + command + "\t" + (ok ? "ok" : "err") + "\t" + Clean(message));
    }

    string BuildState()
    {
        try
        {
            return BuildStateInner();
        }
        catch (Exception error)
        {
            return "{\"inGame\":false,\"error\":\"" + Escape(error.GetType().Name + ": " + error.Message) + "\",\"note\":\"" + Escape(_note) + "\"}";
        }
    }

    string BuildStateInner()
    {
        RGameRI ri = Game.GetGameRI();
        RPlayerController pc = Game.GetPlayerController();
        RGameInfo info = Game.GetGameInfo();
        RPersistentData data = Game.GetPersistentData();

        bool frontend = ri == null || ri.IsFrontend();
        bool loading = false;
        if (ri != null)
        {
            try { loading = ri.IsLevelLoading(ri.CurrentLevel); } catch { }
        }
        RPawnPlayer pawn = null;
        if (!frontend) pawn = Game.GetPlayerPawn();
        bool inGame = !frontend && pawn != null;

        int health = 0, maxHealth = 0;
        if (pawn != null)
        {
            health = pawn.Health;
            maxHealth = pawn.MaxHealth;
            if (maxHealth <= 0) maxHealth = pawn.HealthMax;
        }

        RExperienceSystem xpSystem = pc != null ? pc.ExperienceSystem : null;
        RPersistentShared shared = xpSystem != null ? xpSystem.PShared : null;

        int level = shared != null ? shared.playerLevel : 0;
        double xp = shared != null ? shared.Xp : 0;
        double xpNext = shared != null ? shared.XpForNextUpgrade : 0;
        int upgradePoints = shared != null ? shared.UnlockablesToSpend : (pc != null ? pc.CurrentlyAvailableUpgradesCached : 0);
        int upgradesBought = shared != null ? shared.UpgradesBought : 0;
        int pickups = shared != null ? shared.PickupCount : 0;
        int reveals = shared != null ? shared.PickupRevealsLeft : 0;

        int trophies = 0, riddles = 0, riddlerProgress = 0;
        if (pc != null)
        {
            trophies = pc.CountTrophiesCollected();
            riddles = pc.CountRiddlesComplete();
            riddlerProgress = pc.RiddlerProgressTotal;
        }

        string area = "";
        if (ri != null)
        {
            try
            {
                area = ri.GetCurrentAreaName().ToString();
            }
            catch { }
        }
        string levelName = "";
        string primary = "";
        string side = "";
        int storyPercent = 0;
        double playTime = 0;
        int ballistic = 0, melee = 0;
        int saveSlot = -1;
        int currentChapter = 0, subChapter = 0;
        string objectivesJson = "[]";
        if (data != null)
        {
            levelName = data.CurrentLevel.ToString();
            primary = data.PrimaryObjective.ToString();
            side = data.SideObjective.ToString();
            storyPercent = data.StoryPercentage;
            playTime = data.TotalTimePlayed;
            ballistic = data.BallisticArmour;
            melee = data.MeleeArmour;
            saveSlot = data.SaveGameIndex;
            try { currentChapter = data.CurrentChapter; } catch { }
            try { subChapter = data.CurrentSubChapter; } catch { }
            try { objectivesJson = BuildObjectivesJson(data); } catch { objectivesJson = "[]"; }
        }

        int difficulty = 0;
        if (info != null) difficulty = info.GetDifficulty();

        bool inCombat = false;
        if (ri != null && !frontend) inCombat = ri.IsBatmanInCombat();

        bool hasPos = false;
        double posX = 0, posY = 0, posZ = 0, yaw = 0, camYaw = 0;
        if (pawn != null)
        {
            System.Numerics.Vector3 loc = pawn.Location;
            BmSDK.Rotator rot = pawn.Rotation;
            posX = loc.X;
            posY = loc.Y;
            posZ = loc.Z;
            yaw = rot.Yaw;
            camYaw = yaw;
            hasPos = true;
        }
        // Camera (view) direction: where the player looks. It can differ from the pawn's facing.
        if (pawn != null && pc != null)
        {
            try
            {
                System.Numerics.Vector3 viewLoc;
                BmSDK.Rotator viewRot;
                pc.GetPlayerViewPoint(out viewLoc, out viewRot);
                camYaw = viewRot.Yaw;
            }
            catch { }
        }

        UpdateCollected(pc);

        StringBuilder sb = new StringBuilder(640);
        sb.Append('{');
        sb.Append("\"inGame\":").Append(inGame ? "true" : "false");
        sb.Append(",\"loading\":").Append(loading ? "true" : "false");
        sb.Append(",\"health\":").Append(Int(health));
        sb.Append(",\"maxHealth\":").Append(Int(maxHealth));
        sb.Append(",\"level\":").Append(Int(level));
        sb.Append(",\"xp\":").Append(Num(xp));
        sb.Append(",\"xpNext\":").Append(Num(xpNext));
        sb.Append(",\"upgradePoints\":").Append(Int(upgradePoints));
        sb.Append(",\"upgradesBought\":").Append(Int(upgradesBought));
        sb.Append(",\"upgradesAvailable\":").Append(Int(pc != null ? pc.CurrentlyAvailableUpgradesCached : 0));
        sb.Append(",\"area\":\"").Append(Escape(area)).Append('"');
        sb.Append(",\"levelName\":\"").Append(Escape(levelName)).Append('"');
        sb.Append(",\"primary\":\"").Append(Escape(primary)).Append('"');
        sb.Append(",\"side\":\"").Append(Escape(side)).Append('"');
        sb.Append(",\"storyPercent\":").Append(Int(storyPercent));
        sb.Append(",\"playTime\":").Append(Num(playTime));
        sb.Append(",\"trophies\":").Append(Int(trophies));
        sb.Append(",\"riddles\":").Append(Int(riddles));
        sb.Append(",\"riddlerProgress\":").Append(Int(riddlerProgress));
        sb.Append(",\"pickups\":").Append(Int(pickups));
        sb.Append(",\"reveals\":").Append(Int(reveals));
        sb.Append(",\"ballistic\":").Append(Int(ballistic));
        sb.Append(",\"melee\":").Append(Int(melee));
        sb.Append(",\"difficulty\":").Append(Int(difficulty));
        sb.Append(",\"saveSlot\":").Append(Int(saveSlot));
        sb.Append(",\"inCombat\":").Append(inCombat ? "true" : "false");
        sb.Append(",\"hasPos\":").Append(hasPos ? "true" : "false");
        int currentGadget = -1;
        if (pc != null)
        {
            try
            {
                RInventoryGadget current = pc.GetCurrentGadget();
                if (current != null) currentGadget = current.GadgetListEnum;
            }
            catch { }
        }
        sb.Append(",\"currentGadget\":").Append(Int(currentGadget));
        sb.Append(",\"x\":").Append(Num(posX));
        sb.Append(",\"y\":").Append(Num(posY));
        sb.Append(",\"z\":").Append(Num(posZ));
        sb.Append(",\"yaw\":").Append(Num(yaw));
        sb.Append(",\"camYaw\":").Append(Num(camYaw));
        sb.Append(",\"gadgets\":[");
        if (pawn != null)
        {
            int count = 0;
            foreach (var gadget in pawn.GadgetList)
            {
                if (gadget == null) continue;
                if (count >= 32) break;
                if (count > 0) sb.Append(',');
                string name = gadget.ItemName.ToString();
                string hudName = "";
                try { hudName = gadget.GetGadgetClassNameForHUD().ToString(); } catch { }
                sb.Append("{\"name\":\"").Append(Escape(name)).Append('"');
                sb.Append(",\"hud\":\"").Append(Escape(hudName)).Append('"');
                sb.Append(",\"id\":").Append(Int(gadget.GadgetListEnum));
                sb.Append(",\"ammo\":").Append(Int(gadget.Ammo));
                sb.Append(",\"maxAmmo\":").Append(Int(gadget.MaxAmmo));
                sb.Append(",\"level\":").Append(Int(gadget.UpgradeLevel));
                sb.Append(",\"maxLevel\":").Append(Int(gadget.MaxUpgradeLevel));
                sb.Append('}');
                count++;
            }
        }
        sb.Append(']');
        sb.Append(",\"collected\":").Append(_collectedJson);
        sb.Append(",\"currentChapter\":").Append(Int(currentChapter));
        sb.Append(",\"subChapter\":").Append(Int(subChapter));
        sb.Append(",\"objectives\":").Append(objectivesJson);
        sb.Append(",\"poiDone\":").Append(BuildPoiDoneJson(pc));
        sb.Append(",\"note\":\"").Append(Escape(_note)).Append('"');
        sb.Append('}');
        return sb.ToString();
    }

    // The game keeps the map objective names for the current story step (for example
    // OW_Ch5_Rescue_Sharp) in RPersistentData. Send them so the page can show only
    // the objective markers that are active now.
    static string BuildObjectivesJson(RPersistentData data)
    {
        System.Collections.Generic.List<string> names = new System.Collections.Generic.List<string>();
        AddObjectiveNames(data.ObjectivesMapObj, names);
        AddObjectiveNames(data.ObjectivesNewMapObj, names);
        AddObjectiveNames(data.ObjectivesIncomplete, names);
        StringBuilder sb = new StringBuilder(256);
        sb.Append('[');
        for (int i = 0; i < names.Count; i++)
        {
            if (i > 0) sb.Append(',');
            sb.Append('"').Append(Escape(names[i])).Append('"');
        }
        sb.Append(']');
        return sb.ToString();
    }

    static void AddObjectiveNames(TArray<FString> items, System.Collections.Generic.List<string> names)
    {
        if (items == null) return;
        for (int i = 0; i < items.Count; i++)
        {
            string value = items[i].ToString();
            if (!string.IsNullOrEmpty(value) && !names.Contains(value)) names.Add(value);
        }
    }

    // Side-story points of interest stay in the map ini after the side story is over.
    // Check the save's completion flags for each side story and send the item names that are done.
    static string BuildPoiDoneJson(RPlayerController pc)
    {
        if (pc == null) return "[]";
        string[][] map = new string[][]
        {
            new string[] { "SSRiddlerPOI", "SS_Riddler_Beaten", "Riddler_Hideout_Beaten" },
            new string[] { "SSHushPOI", "SS_Hush_Complete" },
            new string[] { "SSHushPOI2", "SS_Hush_Complete" },
            new string[] { "SSHushPOI3", "SS_Hush_Complete" },
            new string[] { "SSDeadshotPOI", "SS_Deadshot_DeadshotDefeated" },
            new string[] { "SSBanePOI", "SS_Bane_LockedUp" },
            new string[] { "SSMadHatterPOI", "MH_FlooredHatter_Check", "MadHatter_KnockedOut_Check" }
        };
        StringBuilder sb = new StringBuilder(128);
        sb.Append('[');
        int count = 0;
        for (int i = 0; i < map.Length; i++)
        {
            bool done = false;
            for (int j = 1; j < map[i].Length; j++)
            {
                try { if (pc.GetGlobalFlag(map[i][j])) { done = true; break; } } catch { }
            }
            if (!done) continue;
            if (count > 0) sb.Append(',');
            sb.Append('"').Append(Escape(map[i][0])).Append('"');
            count++;
        }
        sb.Append(']');
        return sb.ToString();
    }

    // The save marks each collected map item with a flag named PickedUp_<ItemName>
    // (for example PickedUp_OWA_Pickup_26 or PickedUp_OWA_Camera_9).
    // The page sends the item names it has markers for ("names" command), then this
    // method checks each one with GetGlobalFlag and sends the collected names back.
    void UpdateCollected(RPlayerController pc)
    {
        if (pc == null || _watchNames.Count == 0) return;
        long now = Environment.TickCount64;
        if (now - _lastCollectedMs < 2000) return;
        _lastCollectedMs = now;
        try
        {
            StringBuilder sb = new StringBuilder(2048);
            sb.Append('[');
            int count = 0;
            for (int i = 0; i < _watchNames.Count; i++)
            {
                string name = _watchNames[i];
                bool picked = false;
                try { picked = pc.GetGlobalFlag("PickedUp_" + name); } catch { }
                if (!picked) continue;
                if (count > 0) sb.Append(',');
                sb.Append('"').Append(Escape(name)).Append('"');
                count++;
            }
            sb.Append(']');
            _collectedJson = sb.ToString();
            if (count != _lastCollectedCount)
            {
                _lastCollectedCount = count;
                Debug.Log("[arkham-dual-screen] collected: checked " + _watchNames.Count + " items, found " + count + " picked up");
            }
        }
        catch (Exception error)
        {
            Debug.LogWarning("[arkham-dual-screen] collected check failed: " + error.GetType().Name + ": " + error.Message);
        }
    }

    static string Int(int value)
    {
        return value.ToString(CultureInfo.InvariantCulture);
    }

    static string Num(double value)
    {
        return value.ToString("0.##", CultureInfo.InvariantCulture);
    }

    static string Clean(string text)
    {
        return text.Replace('\t', ' ').Replace('\r', ' ').Replace('\n', ' ');
    }

    static string Escape(string text)
    {
        if (string.IsNullOrEmpty(text)) return "";
        StringBuilder sb = new StringBuilder(text.Length + 8);
        foreach (char c in text)
        {
            switch (c)
            {
                case '"': sb.Append("\\\""); break;
                case '\\': sb.Append("\\\\"); break;
                case '\n': sb.Append("\\n"); break;
                case '\r': sb.Append("\\r"); break;
                case '\t': sb.Append("\\t"); break;
                default:
                    if (c < 32 || c > 126) sb.Append("\\u").Append(((int)c).ToString("x4", CultureInfo.InvariantCulture));
                    else sb.Append(c);
                    break;
            }
        }
        return sb.ToString();
    }
}
