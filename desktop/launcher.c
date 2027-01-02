#define UNICODE
#define _UNICODE
#include <windows.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <strsafe.h>

static const WCHAR app[] = L"Shoe Baby Design Lab";

static int fail(LPCWSTR message) {
    MessageBoxW(NULL, message, app, MB_OK | MB_ICONERROR);
    return 1;
}

// Keep a stable file URL between launches for the editor's localStorage.
static BOOL unpack(WCHAR *path) {
    WCHAR dir[MAX_PATH], temp[MAX_PATH];
    if (FAILED(SHGetFolderPathW(NULL, CSIDL_LOCAL_APPDATA, NULL, 0, dir)) ||
        !PathAppendW(dir, L"Shoe Baby Design Lab")) return FALSE;
    if (!CreateDirectoryW(dir, NULL) && GetLastError() != ERROR_ALREADY_EXISTS) return FALSE;
    if (!PathCombineW(path, dir, L"editor.html")) return FALSE;
    HRSRC res = FindResourceW(NULL, MAKEINTRESOURCEW(101), RT_RCDATA);
    if (!res) return FALSE;
    const void *body = LockResource(LoadResource(NULL, res));
    DWORD bytes = SizeofResource(NULL, res), written = 0;
    if (!body || !bytes || !GetTempFileNameW(dir, L"SBL", 0, temp)) return FALSE;
    HANDLE file = CreateFileW(temp, GENERIC_WRITE, 0, NULL, TRUNCATE_EXISTING,
                              FILE_ATTRIBUTE_NORMAL, NULL);
    BOOL ok = FALSE;
    if (file != INVALID_HANDLE_VALUE) {
        ok = WriteFile(file, body, bytes, &written, NULL) && written == bytes;
        CloseHandle(file);
    }
    if (ok && MoveFileExW(temp, path, MOVEFILE_REPLACE_EXISTING)) return TRUE;
    DeleteFileW(temp);
    return FALSE;
}

int WINAPI WinMain(HINSTANCE instance, HINSTANCE previous, LPSTR args, int show) {
    WCHAR path[MAX_PATH], browser[MAX_PATH], url[4096],
          params[4096 + 32];
    DWORD length = ARRAYSIZE(url);
    if (!unpack(path)) return fail(L"Could not prepare the editor in your Local AppData folder.");
    if (SUCCEEDED(UrlCreateFromPathW(path, url, &length, 0)) &&
        SUCCEEDED(StringCchPrintfW(params, ARRAYSIZE(params), L"--app=\"%ls\"", url))) {
        int roots[] = {CSIDL_PROGRAM_FILESX86, CSIDL_PROGRAM_FILES};
        LPCWSTR browsers[] = {L"Microsoft\\Edge\\Application\\msedge.exe",
                              L"Google\\Chrome\\Application\\chrome.exe"};
        for (int i=0; i<ARRAYSIZE(browsers); ++i)
            for (int j=0; j<ARRAYSIZE(roots); ++j)
                if (SUCCEEDED(SHGetFolderPathW(NULL, roots[j], NULL, 0, browser)) &&
                    PathAppendW(browser, browsers[i]) && PathFileExistsW(browser) &&
                    (INT_PTR)ShellExecuteW(NULL, L"open", browser, params, NULL, SW_SHOWNORMAL)>32)
                    return 0;
    }
    if ((INT_PTR)ShellExecuteW(NULL, L"open", path, NULL, NULL, SW_SHOWNORMAL)>32) return 0;
    return fail(L"Could not open the editor. Install Edge or Chrome, or set a default browser.");
}
