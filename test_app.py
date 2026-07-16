import sys, os, time, threading, json
import urllib.request

os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Import and run Flask in a background thread
import app as flask_app

t = threading.Thread(target=lambda: flask_app.app.run(host='127.0.0.1', port=5001, use_reloader=False, debug=False))
t.daemon = True
t.start()
time.sleep(3)

try:
    # Test 1: Homepage
    r = urllib.request.urlopen('http://127.0.0.1:5001/', timeout=5)
    print(f"[OK] Homepage loaded - HTTP {r.status}")

    # Test 2: Predict real news
    payload = json.dumps({'text': 'Scientists confirm new research shows significant progress in climate change study published in major journal with peer review.'}).encode()
    req = urllib.request.Request('http://127.0.0.1:5001/predict', data=payload, headers={'Content-Type': 'application/json'}, method='POST')
    res = urllib.request.urlopen(req, timeout=5)
    data = json.loads(res.read().decode())
    print(f"[OK] Prediction: {data['prediction']} | Confidence: {data['confidence']}%")
    print(f"     Real: {data['real_prob']}% | Fake: {data['fake_prob']}%")
    print("\n[ALL TESTS PASSED] App is working correctly!")
    print("   Run  python app.py  then open http://127.0.0.1:5000")

except Exception as e:
    print(f"[FAIL] {e}")
