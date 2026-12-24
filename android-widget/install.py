"""Copy the widget into the generated Android project and register it."""
import shutil
from pathlib import Path

src = Path(__file__).parent
main = Path("android/app/src/main")
java = main / "java/com/abhishek/gymmy"
java.mkdir(parents=True, exist_ok=True)
for f in (src / "java").glob("*.java"):
    shutil.copy(f, java / f.name)
shutil.copytree(src / "res", main / "res", dirs_exist_ok=True)

manifest = main / "AndroidManifest.xml"
text = manifest.read_text()
kinds = [("GlassWidget", "glass", "Water glass"), ("WaterWidget", "water", "Water tap"), ("WaterBarWidget", "waterbar", "Water bar"),
         ("WeekWidget", "week", "Week view"), ("DashboardWidget", "dash", "Dashboard"),
         ("ActionsWidget", "actions", "Quick actions")]
receivers = "".join(f"""        <receiver android:name=".{cls}" android:label="{label}" android:exported="false">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/gw_{key}_info" />
        </receiver>
""" for cls, key, label in kinds)
if ".GlassWidget" not in text:
    text = text.replace("</application>", receivers + "    </application>", 1)
    manifest.write_text(text)
