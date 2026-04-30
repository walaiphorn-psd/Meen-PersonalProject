import pyautogui
import time

while True:
    pyautogui.move(100, 0, duration=1)
    pyautogui.move(0, 100, duration=1)
    pyautogui.move(-100, 0, duration=1)
    pyautogui.move(0, -100, duration=1)
    time.sleep(240)  # Wait for 240 seconds before repeating