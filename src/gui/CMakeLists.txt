if(NOT WIN32)
    return()
endif()

# Locate native Microsoft Edge WebView2 SDK (WebView2.h + WebView2LoaderStatic.lib)
set(FLM_WEBVIEW2_SDK_DIR "" CACHE PATH "Path to Microsoft.Web.WebView2 build/native directory")

if(NOT FLM_WEBVIEW2_SDK_DIR)
    set(_wv2_candidates "")
    if(EXISTS "${CMAKE_SOURCE_DIR}/../third_party/webview2/include/WebView2.h")
        list(APPEND _wv2_candidates "${CMAKE_SOURCE_DIR}/../third_party/webview2")
    endif()
    if(DEFINED ENV{NUGET_PACKAGES})
        file(GLOB _wv2_env_pkgs LIST_DIRECTORIES true "$ENV{NUGET_PACKAGES}/microsoft.web.webview2/*/build/native")
        list(SORT _wv2_env_pkgs ORDER DESCENDING)
        list(APPEND _wv2_candidates ${_wv2_env_pkgs})
    endif()
    if(DEFINED ENV{USERPROFILE})
        file(GLOB _wv2_user_pkgs LIST_DIRECTORIES true "$ENV{USERPROFILE}/.nuget/packages/microsoft.web.webview2/*/build/native")
        list(SORT _wv2_user_pkgs ORDER DESCENDING)
        list(APPEND _wv2_candidates ${_wv2_user_pkgs})
    endif()
    foreach(_cand IN LISTS _wv2_candidates)
        if(EXISTS "${_cand}/include/WebView2.h" AND EXISTS "${_cand}/x64/WebView2LoaderStatic.lib")
            set(FLM_WEBVIEW2_SDK_DIR "${_cand}" CACHE PATH "Path to Microsoft.Web.WebView2 build/native directory" FORCE)
            break()
        endif()
    endforeach()
endif()

# ---------------------------------------------------------------------------
# Testable C++20 core library (zero WebView2 dependency)
# ---------------------------------------------------------------------------
add_library(flm_gui_core STATIC
    core/utf8_win.hpp
    core/app_settings.hpp
    core/app_settings.cpp
    core/flm_locator.hpp
    core/flm_locator.cpp
    core/command_builder.hpp
    core/command_builder.cpp
    core/progress_parser.hpp
    core/progress_parser.cpp
    core/process_runner.hpp
    core/process_runner.cpp
    core/http_client.hpp
    core/http_client.cpp
)

target_compile_features(flm_gui_core PUBLIC cxx_std_20)
if(MSVC)
    target_compile_options(flm_gui_core PUBLIC "$<$<COMPILE_LANGUAGE:CXX>:/utf-8>")
endif()
target_include_directories(flm_gui_core PUBLIC
    "${CMAKE_CURRENT_SOURCE_DIR}"
    "${CMAKE_SOURCE_DIR}/include"
)
target_compile_definitions(flm_gui_core PUBLIC
    WIN32_LEAN_AND_MEAN
    NOMINMAX
    UNICODE
    _UNICODE
    _CRT_SECURE_NO_WARNINGS
)
target_link_libraries(flm_gui_core PUBLIC
    advapi32
    ole32
    shell32
    user32
    winhttp
    ws2_32
)

# ---------------------------------------------------------------------------
# Unit & integration tests for flm_gui_core
# ---------------------------------------------------------------------------
add_executable(flm_gui_tests
    tests/gui_core_tests.cpp
)
target_link_libraries(flm_gui_tests PRIVATE flm_gui_core ws2_32)

# ---------------------------------------------------------------------------
# Native Windows Desktop GUI executable (FastFlowLM.exe)
# ---------------------------------------------------------------------------
if(NOT FLM_WEBVIEW2_SDK_DIR OR NOT EXISTS "${FLM_WEBVIEW2_SDK_DIR}/include/WebView2.h")
    include(FetchContent)
    FetchContent_Declare(flm_webview2
        URL "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4314.35/microsoft.web.webview2.1.0.4314.35.nupkg"
        URL_HASH SHA256=90778deb1b77e36292828b4b5833c9255c27533f40e0ddd55891ae718944edc4
        DOWNLOAD_EXTRACT_TIMESTAMP TRUE)
    FetchContent_MakeAvailable(flm_webview2)
    set(FLM_WEBVIEW2_SDK_DIR "${flm_webview2_SOURCE_DIR}/build/native")
endif()
if(NOT EXISTS "${FLM_WEBVIEW2_SDK_DIR}/include/WebView2.h" OR
   NOT EXISTS "${FLM_WEBVIEW2_SDK_DIR}/x64/WebView2LoaderStatic.lib")
    message(FATAL_ERROR
        "Microsoft Edge WebView2 native SDK not found. "
        "Provide -DFLM_WEBVIEW2_SDK_DIR=<path-to-build/native> or restore the Microsoft.Web.WebView2 NuGet package.")
endif()

message(STATUS "FastFlowLM GUI WebView2 SDK: ${FLM_WEBVIEW2_SDK_DIR}")

set_source_files_properties("${CMAKE_CURRENT_SOURCE_DIR}/resource.rc" PROPERTIES
    OBJECT_DEPENDS
        "${CMAKE_CURRENT_SOURCE_DIR}/app_version.hpp;${CMAKE_CURRENT_SOURCE_DIR}/resource.h;${CMAKE_CURRENT_SOURCE_DIR}/web/index.html;${CMAKE_CURRENT_SOURCE_DIR}/web/styles.css;${CMAKE_CURRENT_SOURCE_DIR}/web/app.js;${CMAKE_SOURCE_DIR}/inno/logo.ico"
)

add_executable(FastFlowLM WIN32
    win/main.cpp
    win/main_window.hpp
    win/main_window.cpp
    win/webview_host.hpp
    win/webview_host.cpp
    win/backend_bridge.hpp
    win/backend_bridge.cpp
    resource.h
    resource.rc
    app.manifest
)

target_include_directories(FastFlowLM PRIVATE
    "${FLM_WEBVIEW2_SDK_DIR}/include"
)

target_link_libraries(FastFlowLM PRIVATE
    flm_gui_core
    "${FLM_WEBVIEW2_SDK_DIR}/x64/WebView2LoaderStatic.lib"
    comctl32
    dwmapi
    shlwapi
    version
)

set_target_properties(FastFlowLM PROPERTIES
    OUTPUT_NAME "FastFlowLM"
    RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}"
    RUNTIME_OUTPUT_DIRECTORY_RELEASE "${CMAKE_BINARY_DIR}"
)

# Stage FastFlowLM.exe alongside flm.exe in src/out for immediate local testing
add_custom_command(TARGET FastFlowLM POST_BUILD
    COMMAND ${CMAKE_COMMAND} -E make_directory "${CMAKE_SOURCE_DIR}/out"
    COMMAND ${CMAKE_COMMAND} -E copy_if_different
        "$<TARGET_FILE:FastFlowLM>"
        "${CMAKE_SOURCE_DIR}/out/FastFlowLM.exe"
)

# Integration harness runs beside an installed desktop without opening its profile.
add_executable(flm_gui_probe WIN32 EXCLUDE_FROM_ALL
    win/main.cpp win/main_window.cpp win/webview_host.cpp win/backend_bridge.cpp resource.rc app.manifest)
target_compile_definitions(flm_gui_probe PRIVATE FLM_GUI_TEST_INSTANCE)
target_include_directories(flm_gui_probe PRIVATE "${FLM_WEBVIEW2_SDK_DIR}/include")
target_link_libraries(flm_gui_probe PRIVATE flm_gui_core
    "${FLM_WEBVIEW2_SDK_DIR}/x64/WebView2LoaderStatic.lib" comctl32 dwmapi shlwapi version)
set_target_properties(flm_gui_probe PROPERTIES RUNTIME_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}")
install(TARGETS FastFlowLM RUNTIME DESTINATION bin)
